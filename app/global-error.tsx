"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 p-6 font-sans text-slate-900">
        <div className="max-w-md w-full rounded-xl border bg-white p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-bold">Sự cố hệ thống nghiêm trọng</h1>
          <p className="text-sm text-slate-600">
            Vui lòng nhấn tải lại để khôi phục ứng dụng.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-md bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 cursor-pointer"
          >
            Tải lại ứng dụng
          </button>
        </div>
      </body>
    </html>
  );
}
