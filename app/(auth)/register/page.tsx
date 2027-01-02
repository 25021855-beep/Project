"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, CheckCircle2, Home, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/utils/supabase/client";
import { registerSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Thông tin chưa hợp lệ.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;
      const { error: authError } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            full_name: parsed.data.fullName,
          },
        },
      });

      if (authError) {
        setError(authError.message || "Không thể đăng ký tài khoản.");
        return;
      }

      setSuccess(true);
      toast.success("Đăng ký thành công! Vui lòng kiểm tra email xác nhận.");
    } catch {
      setError("Có lỗi xảy ra khi đăng ký.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-background to-slate-100 p-4">
      <Card className="relative w-full max-w-md shadow-lg animate-pop-in">
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-3.5 left-3.5 h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          asChild
        >
          <Link href="/">
            <Home className="size-3.5" />
            Trang chủ
          </Link>
        </Button>
        <CardHeader className="text-center space-y-2 pt-4">
          <Link
            href="/"
            className="mx-auto flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"
          >
            <BookOpen className="size-6" />
          </Link>
          <CardTitle className="text-2xl">Tạo tài khoản</CardTitle>
          <CardDescription>
            Đăng ký để tạo đề, lưu lịch sử và theo dõi biểu đồ tiến bộ TOEIC
          </CardDescription>
        </CardHeader>
        <CardContent>
          {success ? (
            <Alert variant="success" className="items-center text-center py-6 gap-2">
              <CheckCircle2 className="size-8 text-emerald-600" />
              <AlertDescription className="text-sm">
                Chúng tôi đã gửi email xác nhận tới <strong>{email}</strong>.
                Vui lòng mở email và nhấn vào liên kết kích hoạt để bắt đầu sử dụng.
              </AlertDescription>
            </Alert>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Họ và tên</Label>
                <Input
                  id="fullName"
                  placeholder="Nguyễn Văn A"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="ban@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Mật khẩu (tối thiểu 8 ký tự)</Label>
                <PasswordInput
                  id="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
                <PasswordInput
                  id="confirmPassword"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="size-4 animate-spin" />}
                Đăng ký
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">
          Đã có tài khoản?{" "}
          <Link href="/login" className="ml-1 font-medium text-primary hover:underline">
            Đăng nhập
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
