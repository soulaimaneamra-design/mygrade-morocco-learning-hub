/**
 * Tab 4 — مدير المحتوى (Content Manager).
 * CRUD for lessons / exams / questions with level→subject→options selects
 * sourced from src/data (SAMPLE_LEVELS). Subjects differ per level (1AC
 * divisions vs 1BAC علوم تجريبية), so the subject list follows the level.
 */

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, FileText, HelpCircle, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  AdminCard,
  EmptyState,
  ErrorBanner,
  FieldLabel,
  LoadingRows,
  field,
  fieldArea,
} from "@/components/admin/admin-shared";
import { SAMPLE_LEVELS } from "@/data/levels";
import type { ContentQuestionInput } from "@/lib/admin-dashboard";
import {
  fetchContentForLevel,
  saveLesson,
  saveExam,
  saveQuestion,
  deleteContentRow,
  type ContentKind,
} from "@/lib/mygrade-admin";
import { cn } from "@/lib/utils";

type Kind = ContentKind;

const KIND_META: Record<Kind, { label: string; icon: typeof BookOpen }> = {
  lessons: { label: "الدروس", icon: BookOpen },
  exams: { label: "الفروض والامتحانات", icon: FileText },
  questions: { label: "الأسئلة اليومية", icon: HelpCircle },
};

export function ContentTab() {
  const queryClient = useQueryClient();
  const [levelId, setLevelId] = useState(SAMPLE_LEVELS[0]?.id ?? "");
  const [kind, setKind] = useState<Kind>("lessons");
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [question, setQuestion] = useState<ContentQuestionInput>({
    text: "",
    options: ["", "", "", ""],
    answerIndex: 0,
    explanation: "",
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  const level = SAMPLE_LEVELS.find((l) => l.id === levelId) ?? SAMPLE_LEVELS[0];
  const subjects = useMemo(() => level?.subjects ?? [], [level]);

  const query = useQuery({
    queryKey: ["admin", "content", levelId, kind],
    queryFn: () => fetchContentForLevel(levelId, kind),
    enabled: Boolean(levelId),
  });
  const rows = query.data ?? [];

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["admin", "content", levelId, kind] });

  const resetForm = () => {
    setTitle("");
    setBody("");
    setQuestion({ text: "", options: ["", "", "", ""], answerIndex: 0, explanation: "" });
    setEditingId(null);
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      if (kind === "lessons") return saveLesson({ subject, topic: title, body }, editingId ?? undefined);
      if (kind === "exams") return saveExam({ subject, title, body }, editingId ?? undefined);
      return saveQuestion({ subject, ...question, levelId, streamId: "" }, editingId ?? undefined);
    },
    onSuccess: () => {
      toast.success(editingId ? "حُدِّث المحتوى." : "أُضيف المحتوى بنجاح.");
      resetForm();
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الحفظ."),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteContentRow(kind, id),
    onSuccess: () => {
      toast.success("حُذف العنصر.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الحذف."),
  });

  const switchKind = (next: Kind) => {
    setKind(next);
    resetForm();
  };

  const switchLevel = (next: string) => {
    setLevelId(next);
    setSubject("");
    resetForm();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject) return toast.error("اختر المادة أولاً.");
    if (kind === "questions") {
      if (!question.text.trim()) return toast.error("نص السؤال مطلوب.");
      if (question.options.some((o) => !o.trim())) return toast.error("املأ الخيارات الأربعة كلها.");
    } else if (!title.trim()) {
      return toast.error(kind === "lessons" ? "عنوان الدرس مطلوب." : "عنوان الفرض مطلوب.");
    }
    saveMut.mutate();
  };

  const startEdit = (row: (typeof rows)[number]) => {
    setEditingId(row.id);
    setSubject(row.subject);
    if (kind === "questions") {
      setQuestion({
        text: row.title,
        options: row.options.length ? row.options : ["", "", "", ""],
        answerIndex: row.answerIndex,
        explanation: row.body,
      });
    } else {
      setTitle(row.title);
      setBody(row.body);
    }
  };

  const setOption = (index: number, value: string) =>
    setQuestion((prev) => ({
      ...prev,
      options: prev.options.map((o, i) => (i === index ? value : o)),
    }));

  return (
    <div className="space-y-4">
      <AdminCard title="اختيار المستوى ونوع المحتوى">
        <div className="mt-3 space-y-3">
          <div>
            <FieldLabel>المستوى الدراسي</FieldLabel>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="المستوى الدراسي">
              {SAMPLE_LEVELS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={levelId === l.id}
                  onClick={() => switchLevel(l.id)}
                  className={cn(
                    "h-10 rounded-full border px-3 text-sm font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                    levelId === l.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground",
                  )}
                >
                  {l.nameAr}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="نوع المحتوى">
            {(Object.keys(KIND_META) as Kind[]).map((k) => {
              const Icon = KIND_META[k].icon;
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={kind === k}
                  onClick={() => switchKind(k)}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-[11px] font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                    kind === k
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {KIND_META[k].label}
                </button>
              );
            })}
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title={editingId ? `تعديل ${KIND_META[kind].label}` : `إضافة ${kind === "lessons" ? "درس" : kind === "exams" ? "فرض" : "سؤال"} جديد`}
      >
        <form onSubmit={submit} className="mt-3 space-y-3">
          <div>
            <FieldLabel>المادة ({level?.nameAr ?? "—"})</FieldLabel>
            {subjects.length === 0 ? (
              <p className="text-xs text-muted-foreground">هذا المستوى بلا مواد في البيانات التجريبية.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="المادة">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={subject === s.nameAr}
                    onClick={() => setSubject(s.nameAr)}
                    className={cn(
                      "h-10 rounded-full border px-3 text-sm font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                      subject === s.nameAr
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground",
                    )}
                  >
                    {s.nameAr}
                  </button>
                ))}
              </div>
            )}
          </div>

          {kind === "questions" ? (
            <>
              <label className="block">
                <FieldLabel>نص السؤال</FieldLabel>
                <Textarea
                  value={question.text}
                  onChange={(e) => setQuestion({ ...question, text: e.target.value })}
                  rows={2}
                  placeholder="اكتب السؤال…"
                  className={fieldArea}
                />
              </label>
              <div className="space-y-2">
                {question.options.map((opt, i) => (
                  <label key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="answer-index"
                      checked={question.answerIndex === i}
                      onChange={() => setQuestion({ ...question, answerIndex: i })}
                      className="size-4 accent-primary"
                      aria-label={`الخيار ${i + 1} هو الجواب الصحيح`}
                    />
                    <span className="w-6 shrink-0 text-xs text-muted-foreground">
                      {["أ", "ب", "ج", "د"][i]}
                    </span>
                    <Input
                      value={opt}
                      onChange={(e) => setOption(i, e.target.value)}
                      placeholder={`الخيار ${i + 1}`}
                      className={cn(field, question.answerIndex === i && "border-success")}
                    />
                  </label>
                ))}
                <p className="text-[11px] text-muted-foreground">
                  حدّد الدائرة بجوار الجواب الصحيح.
                </p>
              </div>
              <label className="block">
                <FieldLabel hint="اختياري">شرح الجواب</FieldLabel>
                <Textarea
                  value={question.explanation}
                  onChange={(e) => setQuestion({ ...question, explanation: e.target.value })}
                  rows={2}
                  className={fieldArea}
                />
              </label>
            </>
          ) : (
            <>
              <label className="block">
                <FieldLabel>{kind === "lessons" ? "عنوان الدرس" : "عنوان الفرض / الامتحان"}</FieldLabel>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={kind === "lessons" ? "مثال: الدوال الأسية" : "مثال: فرض محروس 1 — الدورة الأولى"}
                  className={field}
                />
              </label>
              <label className="block">
                <FieldLabel hint="اختياري">النص / المحتوى</FieldLabel>
                <Textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={4}
                  placeholder="اكتب محتوى الدرس أو نص الفرض…"
                  className={fieldArea}
                />
              </label>
            </>
          )}

          <div className="flex gap-2">
            <Button type="submit" disabled={saveMut.isPending} className="h-11 flex-1 rounded-xl">
              <Plus className="size-4" aria-hidden />
              {saveMut.isPending ? "جارٍ الحفظ…" : editingId ? "حفظ التعديلات" : "إضافة"}
            </Button>
            {editingId ? (
              <Button type="button" variant="outline" onClick={resetForm} className="h-11 rounded-xl">
                إلغاء
              </Button>
            ) : null}
          </div>
        </form>
      </AdminCard>

      <AdminCard
        title={`${KIND_META[kind].label} — ${level?.nameAr ?? ""}`}
        description="العناصر المحفوظة في قاعدة البيانات لهذا المستوى والنوع."
      >
        <div className="mb-2 flex items-center justify-between">
          <Badge variant="outline">{rows.length} عنصر</Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
          >
            <RefreshCw className={cn("size-4", query.isFetching && "animate-spin")} aria-hidden />
            تحديث
          </Button>
        </div>
        {query.isPending ? (
          <LoadingRows label="جارٍ تحميل المحتوى…" />
        ) : query.error ? (
          <ErrorBanner message={query.error instanceof Error ? query.error.message : "تعذّر تحميل المحتوى."} />
        ) : rows.length === 0 ? (
          <EmptyState>
            لا {KIND_META[kind].label} بعد لهذا المستوى — أضف أول عنصر من النموذج أعلاه.
          </EmptyState>
        ) : (
          <ul className="divide-y rounded-xl border">
            {rows.map((row) => (
              <li key={row.id} className="flex items-center gap-2 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{row.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {row.subject}
                    {row.body ? ` · ${row.body}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startEdit(row)}
                  aria-label="تعديل"
                  className="grid size-9 shrink-0 place-items-center rounded-lg border outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMut.mutate(row.id)}
                  disabled={deleteMut.isPending}
                  aria-label="حذف"
                  className="grid size-9 shrink-0 place-items-center rounded-lg border text-destructive outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </div>
  );
}