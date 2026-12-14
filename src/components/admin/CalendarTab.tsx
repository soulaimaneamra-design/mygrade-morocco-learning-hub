/**
 * Tab 3 — مدير التقويم (Calendar Manager).
 * CRUD for Moroccan holidays & exams (calendar_events) + one-click
 * idempotent seeding of the 10 fixed Gregorian ministry holidays.
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Pencil, RefreshCw, Sparkles, Trash2 } from "lucide-react";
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
  fmtDate,
} from "@/components/admin/admin-shared";
import type { CalendarEventInput } from "@/lib/admin-dashboard";
import { missingMinistryHolidays } from "@/lib/admin-dashboard";
import {
  deleteCalendarEvent,
  fetchCalendarEvents,
  saveCalendarEvent,
  seedMinistryHolidays,
} from "@/lib/mygrade-admin";
import { cn } from "@/lib/utils";

const EMPTY_FORM: CalendarEventInput = {
  title: "",
  description: "",
  type: "holiday",
  startDate: "",
  endDate: "",
  allDay: true,
};

export function CalendarTab() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CalendarEventInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  const query = useQuery({ queryKey: ["admin", "calendar"], queryFn: fetchCalendarEvents });
  const events = query.data ?? [];
  const missing = missingMinistryHolidays(events);

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "calendar"] });

  const saveMut = useMutation({
    mutationFn: () => saveCalendarEvent(form, editingId ?? undefined),
    onSuccess: () => {
      toast.success(editingId ? "حُدِّث الحدث في التقويم." : "أُضيف الحدث إلى التقويم.");
      setForm(EMPTY_FORM);
      setEditingId(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الحفظ."),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteCalendarEvent(id),
    onSuccess: () => {
      toast.success("حُذف الحدث من التقويم.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الحذف."),
  });

  const seedMut = useMutation({
    mutationFn: () => seedMinistryHolidays(events),
    onSuccess: (res) => {
      toast.success(
        res.inserted > 0
          ? `زُرعت ${res.inserted} عطلة رسمية (تخطّي ${res.skipped} موجودة مسبقاً).`
          : "كل العطل الرسمية موجودة مسبقاً — لا شيء جديد.",
      );
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر زرع العطل."),
  });

  const startEdit = (ev: (typeof events)[number]) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      description: ev.description,
      type: ev.type,
      startDate: ev.startDate.slice(0, 10),
      endDate: ev.endDate ? ev.endDate.slice(0, 10) : "",
      allDay: ev.allDay,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error("عنوان الحدث مطلوب.");
    if (!form.startDate) return toast.error("تاريخ البدء مطلوب.");
    saveMut.mutate();
  };

  return (
    <div className="space-y-4">
      <AdminCard
        title="العطل الرسمية المغربية"
        description="زرعة واحدة بنقرة — تُضاف العطل العشر الثابتة الميلادية غير الموجودة حالياً (مكررات آمنة)."
      >
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            disabled={seedMut.isPending || query.isPending}
            onClick={() => seedMut.mutate()}
            className="h-11 rounded-xl"
          >
            <Sparkles className="size-4" aria-hidden />
            {seedMut.isPending ? "جارٍ الزرع…" : "زرع عطل الوزارة 2026"}
          </Button>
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
          <span className="ms-auto text-[11px] text-muted-foreground">
            ناقص حالياً: {missing.length} من 10
          </span>
        </div>
        {missing.length ? (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            سيُضاف: {missing.map((h) => `${h.title} (${h.startDate})`).join(" · ")}
          </p>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">
            كل عطل 2026 الميلادية الثابتة موجودة. الأعياد الدينية (إسلامية) تتغير كل سنة — أضفها يدوياً بالأسفل.
          </p>
        )}
      </AdminCard>

      <AdminCard
        title={editingId ? "تعديل حدث" : "إضافة حدث جديد"}
        description="عطلة أو امتحان — يظهر في تقويم التلاميذ وتُحسب العطل لخصم Pro التلقائي."
      >
        <form onSubmit={submit} className="mt-3 space-y-3">
          <label className="block">
            <FieldLabel>العنوان</FieldLabel>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="مثال: عطلة رأس السنة الميلادية"
              className={field}
            />
          </label>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="نوع الحدث">
            {(
              [
                ["holiday", "عطلة"],
                ["exam", "امتحان"],
                ["other", "أخرى"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={form.type === value}
                onClick={() => setForm({ ...form, type: value })}
                className={cn(
                  "h-11 rounded-xl border text-sm font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                  form.type === value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <FieldLabel>تاريخ البدء</FieldLabel>
              <Input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                dir="ltr"
                className={cn(field, "font-mono")}
              />
            </label>
            <label className="block">
              <FieldLabel hint="اختياري">تاريخ الانتهاء</FieldLabel>
              <Input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                dir="ltr"
                className={cn(field, "font-mono")}
              />
            </label>
          </div>
          <label className="block">
            <FieldLabel hint="اختياري">الوصف</FieldLabel>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className={fieldArea}
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={saveMut.isPending} className="h-11 flex-1 rounded-xl">
              <CalendarPlus className="size-4" aria-hidden />
              {saveMut.isPending ? "جارٍ الحفظ…" : editingId ? "حفظ التعديلات" : "إضافة إلى التقويم"}
            </Button>
            {editingId ? (
              <Button type="button" variant="outline" onClick={cancelEdit} className="h-11 rounded-xl">
                إلغاء
              </Button>
            ) : null}
          </div>
        </form>
      </AdminCard>

      <AdminCard title="أحداث التقويم الحالية" description="مرتبة زمنياً — الأقرب أولاً.">
        {query.isPending ? (
          <div className="mt-3">
            <LoadingRows label="جارٍ تحميل أحداث التقويم…" />
          </div>
        ) : query.error ? (
          <div className="mt-3">
            <ErrorBanner
              message={query.error instanceof Error ? query.error.message : "تعذّر تحميل التقويم."}
            />
          </div>
        ) : events.length === 0 ? (
          <div className="mt-3">
            <EmptyState>لا أحداث بعد — ازرع عطل الوزارة أو أضف حدثاً يدوياً أعلاه.</EmptyState>
          </div>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border">
            {events.map((ev) => (
              <li key={ev.id} className="flex items-center gap-2 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{ev.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {fmtDate(ev.startDate)}
                    {ev.endDate ? ` ← ${fmtDate(ev.endDate)}` : ""}
                    {ev.description ? ` · ${ev.description}` : ""}
                  </p>
                </div>
                <Badge
                  className={cn(
                    "shrink-0 border-transparent text-[11px]",
                    ev.type === "holiday" && "bg-success text-success-foreground",
                    ev.type === "exam" && "bg-warning text-warning-foreground",
                    ev.type === "other" && "bg-muted text-muted-foreground",
                  )}
                >
                  {ev.type === "holiday" ? "عطلة" : ev.type === "exam" ? "امتحان" : "أخرى"}
                </Badge>
                <button
                  type="button"
                  onClick={() => startEdit(ev)}
                  aria-label={`تعديل ${ev.title}`}
                  className="grid size-9 shrink-0 place-items-center rounded-lg border outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMut.mutate(ev.id)}
                  disabled={deleteMut.isPending}
                  aria-label={`حذف ${ev.title}`}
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