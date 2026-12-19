import { useMemo, useState } from "react";
import { Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAppStore } from "@/store/app-store";
import { bacOverallGrade, troisiemeENADDiGrade, sixiemePrimaireGrade, mentionFor, parseGrade } from "@/lib/grades";

type ExamTab = "bac" | "middle";

function NumberInput({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
      {label}
      <input
        type="number"
        min="0"
        max="20"
        step="0.01"
        dir="ltr"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-xl border bg-background px-3 text-end text-base text-foreground"
      />
    </label>
  );
}

export function MoroccanExamCalculator() {
  const [tab, setTab] = useState<ExamTab>("bac");
  const [bacMode, setBacMode] = useState<"2" | "1">("2");
  const [middleMode, setMiddleMode] = useState<"middle" | "primary">("middle");
  const [continuous, setContinuous] = useState("");
  const [regional, setRegional] = useState("");
  const [national, setNational] = useState("");
  const [local, setLocal] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { setCalculatedAverage } = useAppStore();

  const finalAverage = useMemo(() => {
    const cc = parseGrade(continuous);
    const reg = parseGrade(regional);
    if (tab === "middle") {
      if (middleMode === "primary") {
        if (cc === null || reg === null) return null;
        return sixiemePrimaireGrade(cc, reg);
      }
      const loc = parseGrade(local);
      if (cc === null || loc === null || reg === null) return null;
      return troisiemeENADDiGrade(cc, loc, reg);
    }
    if (bacMode === "1") {
      if (cc === null || reg === null) return null;
      return Number((cc * 0.5 + reg * 0.5).toFixed(2));
    }
    const nat = parseGrade(national);
    if (cc === null || reg === null || nat === null) return null;
    return bacOverallGrade(nat, reg, cc);
  }, [tab, bacMode, middleMode, continuous, regional, national, local]);

  const saveAverage = async () => {
    if (finalAverage === null) return;
    setCalculatedAverage(finalAverage);
    setSaving(true);
    setMessage(null);
    try {
      window.localStorage.setItem("mygrade-final-average", String(finalAverage));
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: subject, error: subjectError } = await supabase
          .from("subjects")
          .insert({ name: "المعدل النهائي", coefficient: 1, position: 0 })
          .select("id")
          .maybeSingle();
        if (subjectError) throw subjectError;
        if (subject) {
          const { error } = await supabase.from("grades").insert({
            subject_id: subject.id,
            label: tab === "bac" ? "الوطني والجهوي" : "الموحد المحلي والجهوي",
            score: finalAverage,
            test_date: new Date().toISOString().slice(0, 10),
          });
          if (error) throw error;
        }
      }
      setMessage("تم الحفظ بنجاح");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تم الحفظ على هذا الجهاز");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-card p-1 shadow-soft">
        <button type="button" onClick={() => setTab("bac")} className={`h-11 rounded-xl text-sm font-semibold ${tab === "bac" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>الوطني والجهوي</button>
        <button type="button" onClick={() => setTab("middle")} className={`h-11 rounded-xl text-sm font-semibold ${tab === "middle" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>الموحد والإقليمي</button>
      </div>

      {tab === "bac" ? (
        <div className="rounded-2xl border bg-card p-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setBacMode("2")} className={`h-10 rounded-xl border text-sm ${bacMode === "2" ? "border-primary bg-primary-soft text-primary" : ""}`}>الثانية باكالوريا</button>
            <button type="button" onClick={() => setBacMode("1")} className={`h-10 rounded-xl border text-sm ${bacMode === "1" ? "border-primary bg-primary-soft text-primary" : ""}`}>الأولى باكالوريا (جهوي)</button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <NumberInput label="المراقبة المستمرة" value={continuous} onChange={setContinuous} />
            <NumberInput label="الامتحان الجهوي" value={regional} onChange={setRegional} />
            {bacMode === "2" ? <NumberInput label="الامتحان الوطني" value={national} onChange={setNational} /> : null}
          </div>
          <p className="text-xs text-muted-foreground">{bacMode === "2" ? "المعادلة: 25% مستمر + 25% جهوي + 50% وطني" : "المعادلة الإقليمية للأولى باكالوريا: 50% مستمر + 50% جهوي"}</p>
        </div>
      ) : (
        <div className="rounded-2xl border bg-card p-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMiddleMode("middle")} className={`h-10 rounded-xl border text-sm ${middleMode === "middle" ? "border-primary bg-primary-soft text-primary" : ""}`}>الثالثة إعدادي</button>
            <button type="button" onClick={() => setMiddleMode("primary")} className={`h-10 rounded-xl border text-sm ${middleMode === "primary" ? "border-primary bg-primary-soft text-primary" : ""}`}>السادسة ابتدائي</button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <NumberInput label="المراقبة المستمرة" value={continuous} onChange={setContinuous} />
            {middleMode === "middle" ? <NumberInput label="الامتحان المحلي" value={local} onChange={setLocal} /> : null}
            <NumberInput label="الامتحان الجهوي / الإقليمي" value={regional} onChange={setRegional} />
          </div>
          <p className="text-xs text-muted-foreground">{middleMode === "middle" ? "المعادلة: 30% مستمر + 30% محلي + 40% جهوي" : "المعادلة الموحدة للسادسة: 50% مستمر + 50% جهوي"}</p>
        </div>
      )}

      <div className="rounded-2xl bg-primary-soft p-5 text-center">
        <p className="text-sm text-muted-foreground">المعدل النهائي</p>
        <p className="mt-1 font-display text-4xl font-bold text-primary" dir="ltr">{finalAverage === null ? "—" : finalAverage.toFixed(2)} <span className="text-base">/ 20</span></p>
        {finalAverage !== null ? <p className="mt-1 text-sm font-medium">{mentionFor(finalAverage)}</p> : null}
        <button type="button" disabled={finalAverage === null || saving} onClick={saveAverage} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50">
          <Save className="size-4" /> حفظ المعدل
        </button>
        {message ? <p className="mt-2 text-xs">{message}</p> : null}
      </div>
    </div>
  );
}
