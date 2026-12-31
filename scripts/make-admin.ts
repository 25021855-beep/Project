import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Cách dùng: npm run make-admin <email>");
    process.exitCode = 1;
    return;
  }

  let profile = await prisma.profile.findUnique({ where: { email } });

  if (!profile) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const secretKey = process.env.SUPABASE_SECRET_KEY;

    if (!url || !secretKey || secretKey === "[TÔI TỰ ĐIỀN]") {
      console.error(
        `Không tìm thấy profile cho "${email}" trong bảng profiles. Vui lòng đăng nhập 1 lần hoặc điền SUPABASE_SECRET_KEY để script tra cứu từ Supabase Auth.`
      );
      process.exitCode = 1;
      return;
    }

    const supabase = createClient(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });

    if (error) {
      console.error("Lỗi tra cứu user từ Supabase Auth:", error.message);
      process.exitCode = 1;
      return;
    }

    const authUser = data.users.find((u) => u.email?.toLowerCase() === email);
    if (!authUser) {
      console.error(`Không tìm thấy tài khoản "${email}" trong Supabase Auth.`);
      process.exitCode = 1;
      return;
    }

    const fullName =
      typeof authUser.user_metadata?.full_name === "string"
        ? authUser.user_metadata.full_name
        : email.split("@")[0];

    profile = await prisma.profile.upsert({
      where: { id: authUser.id },
      update: { role: "ADMIN" },
      create: {
        id: authUser.id,
        email,
        fullName,
        role: "ADMIN",
      },
    });
  } else {
    profile = await prisma.profile.update({
      where: { id: profile.id },
      data: { role: "ADMIN" },
    });
  }

  console.log(`Đã cấp quyền ADMIN cho tài khoản: ${profile.email} (id: ${profile.id})`);
}

main()
  .catch((err) => {
    console.error("Lỗi:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
