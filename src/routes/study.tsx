import { createFileRoute } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { ComingSoonPage, type PlannedItem } from "@/components/shared/ComingSoonPage";

const items: PlannedItem[] = [
  { title: "مكتبة الدروس", description: "دروس وملخصات مرتبة حسب المستوى والمادة.", status: "backend" },
  { title: "مكتبة الامتحانات", description: "فروض وامتحانات سابقة مع عناصر الإجابة.", status: "backend" },
  { title: "مخطط المراجعة", description: "جدول أسبوعي لتنظيم المراجعة والتذكير بالفروض.", status: "backend" },
  { title: "الدفتر الرقمي", description: "ملاحظات وملخصات شخصية محفوظة في حسابك.", status: "backend" },
];

export const Route = createFileRoute("/study")({
  head: () => ({
    meta: [
      { title: "الدراسة — MyGrade" },
      { name: "description", content: "دروس، امتحانات، مخطط مراجعة ودفتر رقمي للتلاميذ المغاربة." },
      { property: "og:title", content: "الدراسة — MyGrade" },
      { property: "og:description", content: "دروس، امتحانات، مخطط مراجعة ودفتر رقمي للتلاميذ المغاربة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ComingSoonPage title="الدراسة" intro="كل ما تحتاجه للمراجعة: الدروس، الامتحانات، المخطط والدفتر." icon={GraduationCap} items={items} />;
}
