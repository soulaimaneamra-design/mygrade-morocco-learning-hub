import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { DailyQuestion } from "@/components/home/DailyQuestion";
import { FeatureGrid } from "@/components/home/FeatureGrid";
import { ProgressSection } from "@/components/home/ProgressSection";
import { SampleTag } from "@/components/home/SampleTag";
import { SearchBar } from "@/components/home/SearchBar";
import { WelcomeHeader } from "@/components/home/WelcomeHeader";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { features, filterFeatures } from "@/data/features";
import { sampleDailyQuestion, sampleProgressStats, sampleSubjectProgress } from "@/data/sample";

const searchSchema = z.object({ q: z.string().optional() });

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "MyGrade — رفيقك الدراسي من الابتدائي إلى الباكالوريا" },
      {
        name: "description",
        content:
          "MyGrade: حاسبة المعدل، مكتبة الدروس والامتحانات، مساعد ذكي ومخطط مراجعة للتلاميذ المغاربة.",
      },
      { property: "og:title", content: "MyGrade — رفيقك الدراسي" },
      {
        property: "og:description",
        content: "تطبيق تعليمي للتلاميذ المغاربة من الابتدائي إلى الثانية باكالوريا.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState(q ?? "");

  const handleSearch = (value: string) => {
    setQuery(value);
    void navigate({
      to: ".",
      search: value.trim() ? { q: value } : {},
      replace: true,
      resetScroll: false,
    });
  };

  const visibleFeatures = filterFeatures(features, query);
  const searching = query.trim().length > 0;

  return (
    <div className="min-h-screen pb-28">
      <WelcomeHeader />

      <main className="mx-auto max-w-3xl px-5">
        <div className="-mt-7">
          <SearchBar value={query} onChange={handleSearch} />
        </div>

        <section className="mt-7" aria-labelledby="features-title">
          <h2 id="features-title" className="mb-3 text-lg font-semibold">
            {searching ? "نتائج البحث" : "أقسام التطبيق"}
          </h2>
          <FeatureGrid features={visibleFeatures} />
        </section>

        {searching ? null : (
          <>
            <section className="mt-8">
              <SectionHeading title="سؤال اليوم" aside={<SampleTag label="سؤال تجريبي" />} />
              <DailyQuestion data={sampleDailyQuestion} />
            </section>

            <section className="mt-8">
              <SectionHeading title="تقدمك الدراسي" aside={<SampleTag />} />
              <ProgressSection stats={sampleProgressStats} subjects={sampleSubjectProgress} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
