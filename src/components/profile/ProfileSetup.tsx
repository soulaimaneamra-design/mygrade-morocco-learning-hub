import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { schoolLevelGroups, branchesForLevel } from "@/data/levels";
import { Notice } from "@/components/shared/Notice";
import { useLanguage } from "@/store/language-store";

type Props = { userId: string; onComplete: () => void };

export function ProfileSetup({ userId, onComplete }: Props) {
  const [levelId, setLevelId] = useState("");
  const [streamId, setStreamId] = useState("");
  const [age, setAge] = useState("");
  const [studyLanguage, setStudyLanguage] = useState<"biof" | "arabic">("arabic");
  const { t, direction } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const branches = branchesForLevel(levelId);

  const save = async () => {
    if (!levelId || !age || (branches.length > 0 && !streamId)) {
      setError("يرجى اختيار المستوى والشعبة وإضافة السن.");
      return;
    }
    setSaving(true);
    setError(null);
    const values = {
      level_id: levelId,
      branch: streamId || null,
      age: Number(age),
      study_language: studyLanguage,
      updated_at: new Date().toISOString(),
    };
    const { error: updateError } = await supabase
      .from("profiles")
      .update(values)
      .eq("id", userId);
    setSaving(false);
    if (updateError) {
      setError("تعذّر حفظ إعدادات الحساب. تأكد من تنفيذ أعمدة الملف الشخصي في Supabase.");
      return;
    }
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-background/95 px-4 py-8 backdrop-blur-sm" dir={direction}>
      <main className="w-full max-w-md rounded-3xl border bg-card p-5 shadow-lift">
        <div className="text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-primary-soft text-primary">
            <GraduationCap className="size-9" aria-hidden />
          </span>
          <h1 className="mt-3 font-display text-xl font-bold">لنجهز حسابك الدراسي</h1>
          <p className="mt-1 text-sm text-muted-foreground">هذه المعلومات تساعد MyGrade على تخصيص تجربتك.</p>
        </div>

        <div className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">المستوى الدراسي</span>
            <select
              value={levelId}
              onChange={(event) => {
                setLevelId(event.target.value);
                setStreamId("");
              }}
              className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
            >
              <option value="">اختر المستوى</option>
              {schoolLevelGroups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.levels.map((level) => (
                    <option key={level.id} value={level.id}>{level.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          {branches.length > 0 && (
            <label className="block">
              <span className="mb-1 block text-xs text-muted-foreground">الشعبة</span>
              <select value={streamId} onChange={(event) => setStreamId(event.target.value)} className="h-11 w-full rounded-xl border bg-background px-3 text-sm">
                <option value="">اختر الشعبة</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.label}</option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">السن</span>
            <input type="number" min="5" max="100" value={age} onChange={(event) => setAge(event.target.value)} className="h-11 w-full rounded-xl border bg-background px-3 text-sm" />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs text-muted-foreground">{t("profile.languageTrack")}</span>
            <select value={studyLanguage} onChange={(event) => setStudyLanguage(event.target.value as "biof" | "arabic")} className="h-11 w-full rounded-xl border bg-background px-3 text-sm">
              <option value="biof">{t("profile.languageTrackBiof")}</option>
              <option value="arabic">{t("profile.languageTrackArabic")}</option>
            </select>
          </label>
        </div>

        {error && <Notice className="mt-3">{error}</Notice>}
        <button type="button" disabled={saving} onClick={() => void save()} className="mt-4 h-12 w-full rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-60">
          {saving ? "جارٍ الحفظ…" : "بدء رحلتي"}
        </button>
      </main>
    </div>
  );
}
