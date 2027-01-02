"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2, Save, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/utils/supabase/client";
import { resetPasswordSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

type ProfileFormProps = {
  profile: {
    id: string;
    email: string;
    fullName: string;
    role: "USER" | "ADMIN";
    createdAtIso: string;
  };
  stats: {
    totalExams: number;
    submittedAttempts: number;
    bestReadingScore: number;
  };
};

export function ProfileForm({ profile, stats }: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.fullName);
  const [savingName, setSavingName] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      toast.error("Họ tên tối thiểu 2 ký tự.");
      return;
    }

    setSavingName(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Không thể cập nhật họ tên.");
        return;
      }
      toast.success("Đã cập nhật hồ sơ!");
      router.refresh();
    } catch {
      toast.error("Lỗi kết nối khi lưu hồ sơ.");
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassError(null);
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setPassError(parsed.error.issues[0]?.message || "Mật khẩu chưa hợp lệ.");
      return;
    }

    setSavingPass(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });
      if (error) {
        setPassError(error.message || "Không thể đổi mật khẩu lúc này.");
        return;
      }
      setPassword("");
      setConfirmPassword("");
      toast.success("Đổi mật khẩu thành công!");
    } catch {
      setPassError("Có lỗi kết nối khi đổi mật khẩu.");
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3 card-stagger">
        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Đề đã tạo
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{stats.totalExams}</CardContent>
        </Card>
        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Lượt bài đã nộp
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{stats.submittedAttempts}</CardContent>
        </Card>
        <Card className="py-4 gap-1 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
          <CardHeader className="px-5 pb-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Điểm Reading cao nhất
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-primary">
            {stats.bestReadingScore > 0 ? `~${stats.bestReadingScore}/495` : "—"}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <UserCheck className="size-4 text-primary" />
            Thông tin cá nhân
          </CardTitle>
          <CardDescription>
            Cập nhật tên hiển thị của bạn trên hệ thống
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveName} className="space-y-4 max-w-lg">
            <div className="space-y-1.5">
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" value={profile.email} disabled />
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Vai trò:</span>
              <Badge variant={profile.role === "ADMIN" ? "default" : "secondary"}>
                {profile.role}
              </Badge>
              <span className="text-xs text-muted-foreground ml-2">
                Tham gia từ {new Date(profile.createdAtIso).toLocaleDateString("vi-VN")}
              </span>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Họ và tên</Label>
              <Input
                id="profile-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={2}
                maxLength={100}
              />
            </div>
            <Button type="submit" disabled={savingName}>
              {savingName ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Lưu thay đổi
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="size-4 text-primary" />
            Đổi mật khẩu
          </CardTitle>
          <CardDescription>
            Đặt mật khẩu mới tối thiểu 8 ký tự cho tài khoản hiện tại
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
            {passError && (
              <Alert variant="destructive">
                <AlertDescription>{passError}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="new-pass">Mật khẩu mới</Label>
              <PasswordInput
                id="new-pass"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-new-pass">Xác nhận mật khẩu mới</Label>
              <PasswordInput
                id="confirm-new-pass"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <Button type="submit" variant="outline" disabled={savingPass}>
              {savingPass && <Loader2 className="size-4 animate-spin" />}
              Cập nhật mật khẩu
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
