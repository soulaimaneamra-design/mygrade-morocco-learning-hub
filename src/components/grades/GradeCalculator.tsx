import { useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { starterSubjects } from "@/data/sample";
import { Notice } from "@/components/shared/Notice";
import { useAppStore } from "@/store/app-store";
import { GradeSummary } from "./GradeSummary";
import { SubjectCard } from "./SubjectCard";
import { MoroccanExamCalculator } from "./MoroccanExamCalculator";
import { branchesForLevel, schoolLevelGroups, curriculumLevelLabel } from "@/data/levels";
import { useLanguage } from "@/store/language-store";

export function GradeCalculator() {
  const { subjects, setSubjects, profile, setProfile } = useAppStore();
  const { t } = useLanguage();
  const [tab, setTab] = useState<"continuous" | "exams">("continuous");
  const branches = branchesForLevel(profile.levelId);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border bg-card p-4 shadow-soft">
        <h2 className="mb-3 font-semibold">{t("grades.levelAndBranch")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted-foreground">المستوى الدراسي</span>
            <select
              value={profile.levelId}
              onChange={(event) => setProfile((prev) => ({ ...prev, levelId: event.target.value, streamId: null }))}
              className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
            >
              <option value="">اختر المستوى</option>
              {schoolLevelGroups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.levels.map((level) => <option key={level.id} value={level.id}>{level.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {branches.length > 0 && (
            <label className="block">
              <span className="mb-1 block text-[11px] text-muted-foreground">الشعبة</span>
              <select
                value={profile.streamId ?? ""}
                onChange={(event) => setProfile((prev) => ({ ...prev, streamId: event.target.value as typeof prev.streamId }))}
                className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
              >
                <option value="">اختر الشعبة</option>
                {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.label}</option>)}
              </select>
            </label>
          )}
        </div>
        {profile.levelId ? (
          <p className="mt-2 text-xs text-muted-foreground">
            الحساب مخصص لـ: {curriculumLevelLabel(profile.levelId)}
            {profile.streamId ? ` · ${branches.find((branch) => branch.id === profile.streamId)?.label ?? ""}` : ""}
          </p>
        ) : null}
      </section>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-card p-1 shadow-soft">
        <button type="button" onClick={() => setTab("continuous")} className={`h-11 rounded-xl text-sm font-semibold ${tab === "continuous" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{t("grades.continuous")}</button>
        <button type="button" onClick={() => setTab("exams")} className={`h-11 rounded-xl text-sm font-semibold ${tab === "exams" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{t("grades.exams")}</button>
      </div>
      {tab === "exams" ? <MoroccanExamCalculator /> : (
        <>
          <GradeSummary subjects={subjects} />

          <Notice>
            المواد والمعاملات المقترحة مجرد نقطة بداية، وهي تختلف حسب المستوى والشعبة: عدّلها لتطابق مقررك.
          </Notice>

      <ul className="space-y-3">
        {subjects.map((subject) => (
          <SubjectCard
            key={subject.id}
            subject={subject}
            onChange={(next) =>
              setSubjects((prev) => prev.map((s) => (s.id === next.id ? next : s)))
            }
            onRemove={() => setSubjects((prev) => prev.filter((s) => s.id !== subject.id))}
          />
        ))}
      </ul>

      {subjects.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
          لا توجد مواد. أضف مادة لتبدأ.
        </p>
      ) : null}

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <button
          type="button"
          onClick={() => setSubjects((prev) => [
            ...prev,
            { id: "new-1", name: "", coefficient: "1", grades: ["", ""] },
          ])}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground">
          <Plus className="size-4" aria-hidden /> {t("grades.addSubject")}
        </button>
        <button
          type="button"
          onClick={() => setSubjects(starterSubjects)}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border bg-card px-4 text-sm font-medium">
          <RotateCcw className="size-4" aria-hidden /> {t("grades.reset")}
        </button>
      </div>

          <Notice tone="backend">
            النقط المحلية محفوظة على هذا الجهاز. الحسابات المسجلة تحتاج حساباً للمزامنة.
          </Notice>
        </>
      )}
    </div>
  );
}
