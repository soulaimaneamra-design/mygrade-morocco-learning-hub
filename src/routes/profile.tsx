import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProfileSettings } from "@/components/profile/ProfileSettings";
import { pageMeta } from "@/lib/seo";
import { useLanguage } from "@/store/language-store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: pageMeta("حسابي — MyGrade", "حساب التلميذ في MyGrade: المستوى الدراسي، اللغة والمظهر."),
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="min-h-screen pb-28">
      <PageHeader title="حسابي" subtitle="الحساب، المستوى، اللغة والمظهر" />
      <main className="mx-auto max-w-3xl px-5 pt-5">
        <ProfileSettings />
      </main>
    </div>
  );
}
