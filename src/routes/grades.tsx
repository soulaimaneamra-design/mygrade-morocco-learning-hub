import { createFileRoute } from "@tanstack/react-router";
import { Calculator } from "lucide-react";
import { ComingSoonPage, type PlannedItem } from "@/components/shared/ComingSoonPage";

const items: PlannedItem[] = [
  { title: "حاسبة المعدل", description: "إدخال النقط والمعاملات وحساب المعدل مباشرة على الهاتف.", status: "soon" },
  { title: "معاملات المواد حسب المستوى", description: "معاملات جاهزة لكل مستوى وشعبة في النظام المغربي.", status: "soon" },
  { title: "حفظ النقط", description: "حفظ نقطك واسترجاعها من أي جهاز.", status: "backend" },
  { title: "تطور المعدل", description: "رسم يوضح تطور معدلك خلال السنة.", status: "backend" },
];

export const Route = createFileRoute("/grades")({
  head: () => ({
    meta: [
      { title: "النقط والمعدل — MyGrade" },
      { name: "description", content: "احسب معدلك وتابع نقطك في كل مادة مع MyGrade." },
      { property: "og:title", content: "النقط والمعدل — MyGrade" },
      { property: "og:description", content: "احسب معدلك وتابع نقطك في كل مادة مع MyGrade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ComingSoonPage title="النقط والمعدل" intro="حاسبة المعدل ومتابعة النقط حسب المواد والمعاملات." icon={Calculator} items={items} />;
}
