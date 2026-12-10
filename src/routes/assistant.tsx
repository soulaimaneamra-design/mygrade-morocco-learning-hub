import { createFileRoute } from "@tanstack/react-router";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { PageHeader } from "@/components/layout/PageHeader";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: pageMeta(
      "المساعد الذكي — MyGrade",
      "واجهة المساعد التعليمي في MyGrade. الذكاء الاصطناعي غير موصول بعد.",
    ),
  }),
  component: AssistantPage,
});

function AssistantPage() {
  return (
    <div className="min-h-screen pb-44">
      <PageHeader title="المساعد الذكي" subtitle="غير موصول بعد" />
      <main className="mx-auto max-w-3xl px-5 pt-5">
        <AssistantChat />
      </main>
    </div>
  );
}
