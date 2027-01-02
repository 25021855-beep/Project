"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BookOpen, Home, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/utils/supabase/client";
import { loginSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const nextPath = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(urlError);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Thông tin chưa hợp lệ.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (authError) {
        if (authError.message.toLowerCase().includes("email not confirmed")) {
          setError("Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.");
        } else {
          setError("Email hoặc mật khẩu không chính xác.");
        }
        return;
      }

      setRedirecting(true);
      toast.success("Đăng nhập thành công!");
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/dashboard";
      router.push(safeNext);
    } catch {
      setRedirecting(false);
      setError("Có lỗi xảy ra khi đăng nhập. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card
      className={`relative w-full max-w-md shadow-lg animate-pop-in transition-all duration-300 ${
        redirecting ? "scale-[0.98] opacity-80" : ""
      }`}
    >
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
        <CardTitle className="text-2xl">Đăng nhập</CardTitle>
        <CardDescription>
          Tiếp tục luyện thi TOEIC và theo dõi tiến độ của bạn
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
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
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Mật khẩu</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-primary hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <PasswordInput
              id="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading || redirecting}>
            {(loading || redirecting) && <Loader2 className="size-4 animate-spin" />}
            {redirecting ? "Đang mở không gian học tập..." : "Đăng nhập"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="ml-1 font-medium text-primary hover:underline">
          Đăng ký ngay
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-background to-slate-100 p-4">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Đang tải...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
