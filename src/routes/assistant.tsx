import { createFileRoute } from "@tanstack/react-router";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { PageHeader } from "@/components/layout/PageHeader";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: pageMeta(
      "المساعد الذكي — MyGrade",
      "اسأل المساعد الذكي واحصل على شرح مبسط لموادك الدراسية، من الابتدائي إلى الثانية باكالوريا.",
    ),
  }),
  component: AssistantPage,
});

function AssistantPage() {
  return (
    <div className="min-h-screen pb-44">
      <PageHeader title="المساعد الذكي" subtitle="اسأل واحصل على شرح مبسط" />
      <main className="mx-auto max-w-3xl px-5 pt-5">
        <AssistantChat />
      </main>
    </div>
  );
}
