import { createFileRoute } from "@tanstack/react-router";
import { AssistantChat } from "@/components/assistant/AssistantChat";
import { PageHeader } from "@/components/layout/PageHeader";
import { pageMeta } from "@/lib/seo";
import { useLanguage } from "@/store/language-store";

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
  const { t, language } = useLanguage();
  const copy = {
    ar:{title:"المساعد الذكي",subtitle:"اسأل واحصل على شرح مبسط"},
    fr:{title:"Assistant intelligent",subtitle:"Posez une question pour obtenir une explication simple"},
    en:{title:"Smart assistant",subtitle:"Ask a question and get a simple explanation"},
  }[language];
  return (
    <div className="min-h-screen pb-44">
      <PageHeader title={copy.title} subtitle={copy.subtitle} />
      <main className="mx-auto max-w-3xl px-5 pt-5">
        <AssistantChat />
      </main>
    </div>
  );
}
