import { createFileRoute } from "@tanstack/react-router";
import { User } from "lucide-react";
import { ComingSoonPage, type PlannedItem } from "@/components/shared/ComingSoonPage";

const items: PlannedItem[] = [
  { title: "إنشاء حساب وتسجيل الدخول", description: "حساب شخصي لحفظ نقطك وتقدمك.", status: "backend" },
  { title: "اختيار المستوى والشعبة", description: "من الابتدائي إلى الثانية باكالوريا.", status: "backend" },
  { title: "تتبع التقدم", description: "إحصائيات حقيقية عن دروسك وامتحاناتك.", status: "backend" },
  { title: "إعدادات التطبيق", description: "اللغة والتنبيهات.", status: "soon" },
];

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "حسابي — MyGrade" },
      { name: "description", content: "حساب التلميذ في MyGrade: المستوى الدراسي والإعدادات." },
      { property: "og:title", content: "حسابي — MyGrade" },
      { property: "og:description", content: "حساب التلميذ في MyGrade: المستوى الدراسي والإعدادات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ComingSoonPage title="حسابي" intro="معلوماتك، مستواك الدراسي وإعدادات التطبيق." icon={User} items={items} />;
}
