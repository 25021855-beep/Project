import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient, Prisma } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();
const backupDir = path.resolve("backup");
const force = process.argv.includes("--force");

const PUBLIC_ORDER = [
  "profiles",
  "question_groups",
  "questions",
  "exams",
  "exam_questions",
  "attempts",
  "attempt_answers",
] as const;

async function getTableColumns(schema: string, table: string): Promise<string[]> {
  const rows = await prisma.$queryRaw<Array<{ column_name: string }>>`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = ${schema}
      AND table_name = ${table}
      AND is_generated = 'NEVER'
    ORDER BY ordinal_position
  `;
  return rows.map((r) => r.column_name);
}

async function main() {
  const countsPath = path.join(backupDir, "counts.json");
  const publicPath = path.join(backupDir, "public-data.json");
  const authPath = path.join(backupDir, "auth-data.json");
  const storagePath = path.join(backupDir, "storage-manifest.json");

  if (!fs.existsSync(publicPath) || !fs.existsSync(authPath) || !fs.existsSync(countsPath)) {
    console.error("Không tìm thấy file backup trong thư mục backup/. Hãy chạy bước sao lưu trước.");
    process.exitCode = 1;
    return;
  }

  const dbUrl = process.env.DATABASE_URL || "";
  if (dbUrl.includes("[YOUR-PASSWORD]") || dbUrl.includes("[MẬT-KHẨU]")) {
    console.error("Vui lòng điền mật khẩu database mới vào .env.local trước khi chạy migrate:from-backup.");
    process.exitCode = 1;
    return;
  }

  const expected = JSON.parse(fs.readFileSync(countsPath, "utf8")) as {
    public: Record<string, number>;
    auth: Record<string, number>;
    storage: Record<string, number>;
  };
  const publicData = JSON.parse(fs.readFileSync(publicPath, "utf8")) as Record<
    string,
    Array<Record<string, unknown>>
  >;
  const authData = JSON.parse(fs.readFileSync(authPath, "utf8")) as {
    usersColumns: string[];
    users: Array<Record<string, unknown>>;
    identitiesColumns: string[];
    identities: Array<Record<string, unknown>>;
  };
  const storageManifest = fs.existsSync(storagePath)
    ? (JSON.parse(fs.readFileSync(storagePath, "utf8")) as Array<{
        name: string;
        public: boolean;
        fileSizeLimit: number | null;
        allowedMimeTypes: string[] | null;
        files: Array<{ path: string }>;
      }>)
    : [];

  // 1) Kiểm tra DB đích có đang trống không
  const existingPublicCounts: Record<string, number> = {};
  for (const table of PUBLIC_ORDER) {
    const res = await prisma.$queryRawUnsafe<Array<{ cnt: number }>>(
      `SELECT COUNT(*)::int AS cnt FROM "public"."${table}"`
    );
    existingPublicCounts[table] = res[0].cnt;
  }
  const existingAuthRes = await prisma.$queryRaw<Array<{ cnt: number }>>`
    SELECT COUNT(*)::int AS cnt FROM auth.users
  `;
  const hasExistingData =
    Object.values(existingPublicCounts).some((c) => c > 0) || existingAuthRes[0].cnt > 0;

  if (hasExistingData && !force) {
    console.warn("\n⚠️ CẢNH BÁO: Database mới KHÔNG trống! Dừng lại trước khi ghi.");
    console.warn("Số dòng hiện có trên DB đích:", {
      public: existingPublicCounts,
      authUsers: existingAuthRes[0].cnt,
    });
    console.warn("Chạy lại với cờ --force nếu bạn muốn chèn bổ sung an toàn (ON CONFLICT DO NOTHING).");
    process.exitCode = 1;
    return;
  }

  // 2) Chuyển auth.users & auth.identities (giữ nguyên UUID & encrypted_password)
  const targetUserCols = await getTableColumns("auth", "users");
  const commonUserCols = authData.usersColumns.filter((c) => targetUserCols.includes(c));
  if (authData.users.length > 0 && commonUserCols.length > 0) {
    const colList = commonUserCols.map((c) => `"${c}"`).join(", ");
    const payload = JSON.stringify(authData.users);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "auth"."users" (${colList})
       SELECT ${colList}
       FROM jsonb_populate_recordset(NULL::"auth"."users", $1::jsonb)
       ON CONFLICT ("id") DO NOTHING`,
      payload
    );
    console.log(`Đã nhập auth.users (${authData.users.length} bản ghi nguồn, idempotent).`);
  }

  const targetIdCols = await getTableColumns("auth", "identities");
  const commonIdCols = authData.identitiesColumns.filter((c) => targetIdCols.includes(c));
  if (authData.identities.length > 0 && commonIdCols.length > 0) {
    const colList = commonIdCols.map((c) => `"${c}"`).join(", ");
    const payload = JSON.stringify(authData.identities);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "auth"."identities" (${colList})
       SELECT ${colList}
       FROM jsonb_populate_recordset(NULL::"auth"."identities", $1::jsonb)
       ON CONFLICT DO NOTHING`,
      payload
    );
    console.log(`Đã nhập auth.identities (${authData.identities.length} bản ghi nguồn, idempotent).`);
  }

  // 3) Chuyển 7 bảng public theo đúng thứ tự khóa ngoại (batch jsonb_populate_recordset)
  for (const table of PUBLIC_ORDER) {
    const rows = publicData[table] ?? [];
    if (rows.length === 0) {
      console.log(`Bỏ qua public.${table} (0 dòng).`);
      continue;
    }

    const cols = await getTableColumns("public", table);
    const colList = cols.map((c) => `"${c}"`).join(", ");
    const chunkSize = 250;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const payload = JSON.stringify(chunk);
      await prisma.$executeRaw(
        Prisma.sql`INSERT INTO ${Prisma.raw(`"public"."${table}"`)} (${Prisma.raw(colList)})
          SELECT ${Prisma.raw(colList)}
          FROM jsonb_populate_recordset(NULL::${Prisma.raw(`"public"."${table}"`)}, ${payload}::jsonb)
          ON CONFLICT DO NOTHING`
      );
    }
    console.log(`Đã nhập public.${table}: ${rows.length} dòng nguồn (idempotent).`);
  }

  // 4) Kiểm tra và tạo/upload Storage bucket nếu có file thật + secret key
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbSecret = process.env.SUPABASE_SECRET_KEY;
  const newStorageCounts: Record<string, number> = {};

  if (sbUrl && sbSecret && sbSecret !== "[TÔI TỰ ĐIỀN]") {
    const supabase = createClient(sbUrl, sbSecret, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: existingBuckets } = await supabase.storage.listBuckets();
    for (const b of storageManifest) {
      const found = existingBuckets?.some((eb) => eb.name === b.name);
      if (!found) {
        await supabase.storage.createBucket(b.name, {
          public: b.public,
          fileSizeLimit: b.fileSizeLimit ?? 25 * 1024 * 1024,
          allowedMimeTypes: b.allowedMimeTypes ?? undefined,
        });
        console.log(`Đã tạo bucket "${b.name}" (public=${b.public}).`);
      }
      let uploaded = 0;
      for (const f of b.files) {
        const localFile = path.join(backupDir, "storage", b.name, f.path);
        if (!fs.existsSync(localFile)) continue;
        const buffer = fs.readFileSync(localFile);
        const { error } = await supabase.storage
          .from(b.name)
          .upload(f.path, buffer, { upsert: true });
        if (!error) uploaded++;
      }
      newStorageCounts[b.name] = uploaded;
      console.log(`Bucket "${b.name}": đã đồng bộ ${uploaded}/${b.files.length} file.`);
    }
  } else {
    console.log("Bỏ qua bước tạo bucket/upload storage vì chưa điền SUPABASE_SECRET_KEY.");
  }

  // 5) Bảng đối chiếu cuối cùng
  console.log("\n=== BẢNG ĐỐI CHIẾU SỐ DÒNG (CŨ vs MỚI) ===");
  let allMatch = true;

  for (const table of PUBLIC_ORDER) {
    const res = await prisma.$queryRawUnsafe<Array<{ cnt: number }>>(
      `SELECT COUNT(*)::int AS cnt FROM "public"."${table}"`
    );
    const oldCnt = expected.public[table] ?? 0;
    const newCnt = res[0].cnt;
    const ok = oldCnt === newCnt;
    if (!ok) allMatch = false;
    console.log(`  public.${table.padEnd(18)} | Cũ: ${String(oldCnt).padStart(5)} | Mới: ${String(newCnt).padStart(5)} | ${ok ? "KHỚP" : "LỆCH!"}`);
  }

  const newAuthUsers = await prisma.$queryRaw<Array<{ cnt: number }>>`SELECT COUNT(*)::int AS cnt FROM auth.users`;
  const newAuthIds = await prisma.$queryRaw<Array<{ cnt: number }>>`SELECT COUNT(*)::int AS cnt FROM auth.identities`;
  for (const [label, oldCnt, newCnt] of [
    ["auth.users", expected.auth.users ?? 0, newAuthUsers[0].cnt],
    ["auth.identities", expected.auth.identities ?? 0, newAuthIds[0].cnt],
  ] as const) {
    const ok = oldCnt === newCnt;
    if (!ok) allMatch = false;
    console.log(`  ${label.padEnd(25)} | Cũ: ${String(oldCnt).padStart(5)} | Mới: ${String(newCnt).padStart(5)} | ${ok ? "KHỚP" : "LỆCH!"}`);
  }

  console.log(
    allMatch
      ? "\n✅ TOÀN BỘ DỮ LIỆU ĐÃ KHỚP 100%!"
      : "\n⚠️ Có bảng chưa khớp, vui lòng kiểm tra chi tiết bên trên."
  );
}

main()
  .catch((err) => {
    console.error("Lỗi chuyển dữ liệu:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
