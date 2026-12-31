import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  const bucketName = process.env.SUPABASE_STORAGE_BUCKET || "toeic-media";

  if (!url || !secretKey || secretKey === "[TÔI TỰ ĐIỀN]") {
    console.error(
      "Lỗi: Vui lòng điền SUPABASE_SECRET_KEY thật (không kèm dấu [ ]) vào .env.local trước khi chạy npm run setup."
    );
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) {
    console.error("Không thể lấy danh sách bucket:", listError.message);
    process.exitCode = 1;
    return;
  }

  const exists = buckets?.some((b) => b.name === bucketName);
  if (exists) {
    console.log(`Bucket riêng tư "${bucketName}" đã tồn tại.`);
    const { error: updateError } = await supabase.storage.updateBucket(bucketName, {
      public: false,
      fileSizeLimit: 25 * 1024 * 1024,
      allowedMimeTypes: [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/x-wav",
        "audio/ogg",
        "audio/mp4",
        "audio/x-m4a",
        "audio/aac",
      ],
    });
    if (updateError) {
      console.warn("Cảnh báo cập nhật cấu hình bucket:", updateError.message);
    } else {
      console.log(`Đã đồng bộ cấu hình riêng tư cho bucket "${bucketName}".`);
    }
    return;
  }

  const { error: createError } = await supabase.storage.createBucket(bucketName, {
    public: false,
    fileSizeLimit: 25 * 1024 * 1024,
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/x-wav",
      "audio/ogg",
      "audio/mp4",
      "audio/x-m4a",
      "audio/aac",
    ],
  });

  if (createError) {
    console.error(`Lỗi tạo bucket "${bucketName}":`, createError.message);
    process.exitCode = 1;
    return;
  }

  console.log(`Đã tạo thành công bucket riêng tư "${bucketName}" trên Supabase Storage.`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
