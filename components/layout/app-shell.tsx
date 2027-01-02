import type { Profile } from "@prisma/client";
import { Navbar } from "@/components/layout/navbar";
import { PageTransition } from "@/components/ui/page-transition";
import { getOrCreateProfile } from "@/lib/auth";

export async function AppShell({
  children,
  profile: providedProfile,
}: {
  children: React.ReactNode;
  profile?: Profile | null;
}) {
  let profile = providedProfile;
  if (profile === undefined) {
    try {
      profile = await getOrCreateProfile();
    } catch {
      profile = null;
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        user={
          profile
            ? {
                id: profile.id,
                email: profile.email,
                fullName: profile.fullName,
                role: profile.role,
              }
            : null
        }
      />
      <main className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <footer className="border-t bg-card py-5 text-center text-xs text-muted-foreground">
        TOEIC Master VN · Hệ thống luyện thi TOEIC Reading &amp; Từ vựng · Điểm số quy đổi mang tính chất ước tính tham khảo.
      </footer>
    </div>
  );
}
