import { AppShell } from "@/components/layout/app-shell";
import { ProfileForm } from "@/components/layout/profile-form";
import { requireUserPage } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const profile = await requireUserPage("/profile");

  const [totalExams, submittedAttempts, bestAgg] = await Promise.all([
    prisma.exam.count({ where: { userId: profile.id } }),
    prisma.attempt.count({ where: { userId: profile.id, status: "SUBMITTED" } }),
    prisma.attempt.aggregate({
      where: { userId: profile.id, status: "SUBMITTED", readingScore: { not: null } },
      _max: { readingScore: true },
    }),
  ]);

  return (
    <AppShell profile={profile}>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hồ sơ cá nhân</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Quản lý thông tin tài khoản, đổi mật khẩu và xem tổng quan học tập.
          </p>
        </div>
        <ProfileForm
          profile={{
            id: profile.id,
            email: profile.email,
            fullName: profile.fullName,
            role: profile.role,
            createdAtIso: profile.createdAt.toISOString(),
          }}
          stats={{
            totalExams,
            submittedAttempts,
            bestReadingScore: bestAgg._max.readingScore ?? 0,
          }}
        />
      </div>
    </AppShell>
  );
}
