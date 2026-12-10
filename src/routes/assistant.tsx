import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { ComingSoonPage, type PlannedItem } from "@/components/shared/ComingSoonPage";

const items: PlannedItem[] = [
  { title: "محادثة مع المساعد", description: "اطرح سؤالك واحصل على شرح مبسط خطوة بخطوة.", status: "backend" },
  { title: "شرح حسب المستوى", description: "إجابات مناسبة لمستواك الدراسي ومقررك.", status: "backend" },
  { title: "سجل المحادثات", description: "الرجوع إلى أسئلتك السابقة في أي وقت.", status: "backend" },
];

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "المساعد الذكي — MyGrade" },
      { name: "description", content: "مساعد تعليمي بالذكاء الاصطناعي يشرح الدروس ويجيب عن أسئلتك." },
      { property: "og:title", content: "المساعد الذكي — MyGrade" },
      { property: "og:description", content: "مساعد تعليمي بالذكاء الاصطناعي يشرح الدروس ويجيب عن أسئلتك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ComingSoonPage title="المساعد الذكي" intro="مساعد بالذكاء الاصطناعي يشرح لك الدروس ويساعدك في التمارين." icon={Sparkles} items={items} />;
}
