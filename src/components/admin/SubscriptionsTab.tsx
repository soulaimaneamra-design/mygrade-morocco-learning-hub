/**
 * Tab 1 — الاشتراكات والأكواد (Subscriptions & Codes).
 * Pending payment proofs first (`pending_review`), receipt image preview,
 * approve-full-duration / reject-&-revoke, plus single/bulk activation
 * codes (7/30/90/270 days) with 1-click copy.
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Check,
  Copy,
  Crown,
  Eye,
  ImageOff,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AdminCard,
  EmptyState,
  ErrorBanner,
  FieldLabel,
  LoadingRows,
  copyText,
  field,
  fmtDate,
} from "@/components/admin/admin-shared";
import { ACTIVATION_DURATIONS } from "@/lib/admin-dashboard";
import {
  approveProRequest,
  deleteActivationCode,
  fetchActivationCodes,
  fetchProRequests,
  fetchReceiptUrl,
  fetchStudentLabels,
  generateActivationCodesDb,
  rejectProRequest,
  type ActivationCodeRow,
  type ProRequestRow,
} from "@/lib/mygrade-admin";
import { RECHARGE_OPERATORS, formatMad, type ProPlan } from "@/lib/pro-plans";
import { cn } from "@/lib/utils";

const STATUS_META: Record<string, { label: string; className: string }> = {
  pending_review: {
    label: "قيد المراجعة",
    className: "bg-warning text-warning-foreground border-transparent",
  },
  approved: { label: "مفعّل Pro", className: "bg-success text-success-foreground border-transparent" },
  rejected: { label: "مرفوض", className: "bg-destructive text-destructive-foreground border-transparent" },
};

function operatorLabel(id: string): string {
  return RECHARGE_OPERATORS.find((o) => o.id === id)?.label ?? id;
}

export function SubscriptionsTab({ plans }: { plans: ProPlan[] }) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"pending_review" | "all">("pending_review");
  const [preview, setPreview] = useState<ProRequestRow | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [justCopied, setJustCopied] = useState<string | null>(null);

  const requestsQuery = useQuery({ queryKey: ["admin", "pro_requests"], queryFn: fetchProRequests });
  const codesQuery = useQuery({
    queryKey: ["admin", "activation_codes"],
    queryFn: () => fetchActivationCodes(100),
  });

  const requests = requestsQuery.data ?? [];
  const userIds = [...new Set(requests.map((r) => r.userId).filter((id): id is string => Boolean(id)))];
  const labelsQuery = useQuery({
    queryKey: ["admin", "student-labels", userIds.join(",")],
    queryFn: () => fetchStudentLabels(userIds),
    enabled: userIds.length > 0,
  });
  const labels = labelsQuery.data ?? {};

  const visible =
    filter === "pending_review" ? requests.filter((r) => r.status === "pending_review") : requests;
  const pendingCount = requests.filter((r) => r.status === "pending_review").length;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "pro_requests"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "activation_codes"] });
    void queryClient.invalidateQueries({ queryKey: ["pro", "catalog"] });
  };

  const approveMut = useMutation({
    mutationFn: (req: ProRequestRow) => approveProRequest(req, plans),
    onSuccess: (res) => {
      toast.success(`تم تفعيل Pro كاملاً (${res.days} يوم) — ينتهي في ${fmtDate(res.expiresAt)}`);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر التفعيل."),
  });

  const rejectMut = useMutation({
    mutationFn: (req: ProRequestRow) => rejectProRequest(req),
    onSuccess: () => {
      toast.success("تم الرفض وسحب Pro من الحساب.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الرفض."),
  });

  const deleteCodeMut = useMutation({
    mutationFn: (id: string) => deleteActivationCode(id),
    onSuccess: () => {
      toast.success("حُذف الرمز غير المستعمل.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الحذف."),
  });

  const openPreview = async (req: ProRequestRow) => {
    setPreview(req);
    setPreviewUrl(null);
    setLoadingPreview(Boolean(req.receiptPath));
    if (req.receiptPath) {
      const url = await fetchReceiptUrl(req.receiptPath);
      setPreviewUrl(url);
      setLoadingPreview(false);
    }
  };

  const copy = async (text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setJustCopied(text);
      toast.success("نُسخ الرمز.");
      window.setTimeout(() => setJustCopied((c) => (c === text ? null : c)), 1800);
    } else {
      toast.error("تعذّر النسخ التلقائي — انسخ الكود يدوياً.");
    }
  };

  const busyId = approveMut.isPending
    ? approveMut.variables?.id
    : rejectMut.isPending
      ? rejectMut.variables?.id
      : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={filter === "pending_review" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("pending_review")}
          className="rounded-full"
        >
          قيد المراجعة ({pendingCount})
        </Button>
        <Button
          type="button"
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
          className="rounded-full"
        >
          الكل ({requests.length})
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => requestsQuery.refetch()}
          disabled={requestsQuery.isFetching}
          className="ms-auto"
        >
          <RefreshCw className={cn("size-4", requestsQuery.isFetching && "animate-spin")} aria-hidden />
          تحديث
        </Button>
      </div>

      {requestsQuery.isPending ? (
        <LoadingRows label="جارٍ تحميل طلبات الدفع…" />
      ) : requestsQuery.error ? (
        <ErrorBanner
          message={requestsQuery.error instanceof Error ? requestsQuery.error.message : "تعذّر تحميل الطلبات."}
        />
      ) : visible.length === 0 ? (
        <EmptyState>
          {filter === "pending_review"
            ? "لا طلبات دفع بانتظار المراجعة حالياً. 🎉"
            : "لا طلبات دفع بعد. ستظهر هنا طلبات التلاميذ (pro_requests) فور إرسالها."}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {visible.map((req) => {
            const meta = STATUS_META[req.status] ?? {
              label: req.status,
              className: "bg-muted text-muted-foreground",
            };
            const plan = plans.find((p) => p.id === req.planId);
            const isPending = req.status === "pending_review";
            const busy = busyId === req.id;
            return (
              <AdminCard key={req.id} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Crown className="size-4 text-amber-500" aria-hidden />
                  <span className="font-semibold">
                    {req.userId ? (labels[req.userId] ?? `${req.userId.slice(0, 8)}…`) : "بدون حساب"}
                  </span>
                  <Badge className={meta.className}>{meta.label}</Badge>
                  {req.provisionalGranted ? (
                    <Badge variant="outline" className="text-[11px]">
                      تجريبي 24h مفعّل
                    </Badge>
                  ) : null}
                  <span className="ms-auto text-[11px] text-muted-foreground">{fmtDate(req.createdAt)}</span>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
                  <span>
                    الباقة: <strong className="text-foreground">{plan?.nameAr ?? req.planId}</strong>
                    {plan ? ` · ${formatMad(plan.priceMad)}` : ""}
                  </span>
                  <span>الوسيلة: {operatorLabel(req.operator)}</span>
                  <span>الدليل: {req.proofKind === "code" ? "رمز تعبئة" : "لقطة وصل"}</span>
                  <span dir="ltr" className="text-end font-mono">
                    {req.proofKind === "code" ? (req.rechargeCode ?? "—") : (req.receiptName ?? "—")}
                  </span>
                </div>
                {req.note ? (
                  <p className="mt-1 text-xs text-muted-foreground">ملاحظة التلميذ: {req.note}</p>
                ) : null}
                {req.reviewedAt ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">رُوجع في: {fmtDate(req.reviewedAt)}</p>
                ) : null}

                {isPending ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy || !req.userId}
                      onClick={() => approveMut.mutate(req)}
                      className="rounded-xl bg-success text-success-foreground hover:bg-success/90"
                    >
                      <ShieldCheck className="size-4" aria-hidden />
                      {busy && approveMut.isPending ? "جارٍ التفعيل…" : "اعتماد المدة الكاملة"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => rejectMut.mutate(req)}
                      className="rounded-xl"
                    >
                      <Ban className="size-4" aria-hidden />
                      {busy && rejectMut.isPending ? "جارٍ الرفض…" : "رفض وسحب Pro"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void openPreview(req)}
                      className="rounded-xl"
                    >
                      <Eye className="size-4" aria-hidden />
                      عرض الدليل
                    </Button>
                  </div>
                ) : (
                  <div className="mt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void openPreview(req)}
                      className="rounded-xl"
                    >
                      <Eye className="size-4" aria-hidden />
                      عرض الدليل
                    </Button>
                  </div>
                )}
              </AdminCard>
            );
          })}
        </div>
      )}

      <ActivationCodesSection
        codes={codesQuery.data ?? []}
        loading={codesQuery.isPending}
        error={codesQuery.error}
        justCopied={justCopied}
        onCopy={copy}
        onDelete={(id) => deleteCodeMut.mutate(id)}
        onGenerated={invalidate}
      />

      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle>دليل الدفع</DialogTitle>
            <DialogDescription>
              {preview ? `طلب ${labels[preview.userId ?? ""] ?? ""} — ${operatorLabel(preview.operator)}` : ""}
            </DialogDescription>
          </DialogHeader>
          {preview ? (
            <div className="space-y-3">
              {preview.proofKind === "code" ? (
                <div className="rounded-xl bg-muted p-3">
                  <p className="text-[11px] text-muted-foreground">رمز التعبئة (14 رقماً)</p>
                  <p dir="ltr" className="mt-1 text-center font-mono text-lg font-bold tracking-widest">
                    {preview.rechargeCode ?? "—"}
                  </p>
                  {preview.note ? (
                    <p className="mt-1 text-center text-xs text-muted-foreground">{preview.note}</p>
                  ) : null}
                </div>
              ) : loadingPreview ? (
                <p className="text-sm text-muted-foreground" role="status">
                  جارٍ تحميل صورة الوصل…
                </p>
              ) : preview.receiptPath && previewUrl ? (
                <img
                  src={previewUrl}
                  alt="لقطة وصل الدفع"
                  className="max-h-[60vh] w-full rounded-xl border object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center">
                  <ImageOff className="size-8 text-muted-foreground" aria-hidden />
                  <p className="text-sm text-muted-foreground">
                    صورة الوصل: <span dir="ltr" className="font-mono">{preview.receiptName ?? "—"}</span>
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    النسخة الحالية من التطبيق تحفظ اسم الملف فقط (بلا رفع للخادم)، فلا توجد صورة للعرض.
                    تحقق من رمز التعبئة / ملاحظة التلميذ، أو اطلب لقطة واضحة قبل الاعتماد.
                  </p>
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  type="button"
                  disabled={approveMut.isPending || !preview.userId || preview.status !== "pending_review"}
                  onClick={() => approveMut.mutate(preview)}
                  className="flex-1 rounded-xl bg-success text-success-foreground hover:bg-success/90"
                >
                  <ShieldCheck className="size-4" aria-hidden />
                  اعتماد المدة الكاملة
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={rejectMut.isPending || preview.status !== "pending_review"}
                  onClick={() => rejectMut.mutate(preview)}
                  className="flex-1 rounded-xl"
                >
                  <Ban className="size-4" aria-hidden />
                  رفض وسحب Pro
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ActivationCodesSection({
  codes,
  loading,
  error,
  justCopied,
  onCopy,
  onDelete,
  onGenerated,
}: {
  codes: ActivationCodeRow[];
  loading: boolean;
  error: Error | null;
  justCopied: string | null;
  onCopy: (text: string) => void;
  onDelete: (id: string) => void;
  onGenerated: () => void;
}) {
  const [days, setDays] = useState<number>(30);
  const [count, setCount] = useState(1);
  const [freshCodes, setFreshCodes] = useState<string[]>([]);

  const generateMut = useMutation({
    mutationFn: () => generateActivationCodesDb(days, count),
    onSuccess: (list) => {
      setFreshCodes(list);
      toast.success(`أُنشئ ${list.length} رمز تفعيل (${days} يوم).`);
      onGenerated();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر إنشاء الرموز."),
  });

  const copyAll = async () => {
    await onCopy(freshCodes.join("\n"));
  };

  return (
    <AdminCard title="رموز التفعيل" description="رموز استعمال واحد — يفعّل التلميذ بها Pro فوراً من صفحة Pro.">
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="block">
          <FieldLabel>مدة الرمز</FieldLabel>
          <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label="مدة الرمز">
            {ACTIVATION_DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={days === d}
                onClick={() => setDays(d)}
                className={cn(
                  "h-11 rounded-xl border text-sm font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                  days === d
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground",
                )}
              >
                {d} يوم
              </button>
            ))}
          </div>
        </label>
        <label className="block">
          <FieldLabel hint="من 1 إلى 100">العدد</FieldLabel>
          <Input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
            dir="ltr"
            className={cn(field, "text-center font-mono")}
          />
        </label>
        <div className="flex items-end">
          <Button
            type="button"
            disabled={generateMut.isPending}
            onClick={() => generateMut.mutate()}
            className="h-11 w-full rounded-xl"
          >
            <KeyRound className="size-4" aria-hidden />
            {generateMut.isPending ? "جارٍ الإنشاء…" : count > 1 ? `إنشاء ${count} رموز` : "إنشاء رمز"}
          </Button>
        </div>
      </div>

      {freshCodes.length ? (
        <div className="mt-3 rounded-xl bg-primary-soft p-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-secondary-foreground">
              الرموز الجديدة ({freshCodes.length})
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void copyAll()}
              className="ms-auto rounded-xl bg-background"
            >
              <Copy className="size-4" aria-hidden />
              نسخ الكل
            </Button>
          </div>
          <ul className="mt-2 space-y-1">
            {freshCodes.map((code) => (
              <li key={code} className="flex items-center gap-2 rounded-lg bg-background px-2 py-1.5">
                <span dir="ltr" className="flex-1 text-center font-mono text-sm font-bold tracking-wider">
                  {code}
                </span>
                <button
                  type="button"
                  onClick={() => onCopy(code)}
                  aria-label={`نسخ الرمز ${code}`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg border outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  {justCopied === code ? (
                    <Check className="size-4 text-success" aria-hidden />
                  ) : (
                    <Copy className="size-4" aria-hidden />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <h4 className="mt-4 text-sm font-semibold">آخر الرموز</h4>
      {loading ? (
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          جارٍ تحميل الرموز…
        </p>
      ) : error ? (
        <div className="mt-2">
          <ErrorBanner message={error.message} />
        </div>
      ) : codes.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          لا رموز بعد — أنشئ أول رمز أعلاه.
        </p>
      ) : (
        <ul className="mt-2 divide-y rounded-xl border">
          {codes.slice(0, 30).map((row) => (
            <li key={row.id} className="flex items-center gap-2 px-3 py-2">
              <span dir="ltr" className="min-w-0 flex-1 truncate font-mono text-sm font-semibold">
                {row.code}
              </span>
              <Badge variant="outline" className="shrink-0 text-[11px]">
                {row.days} يوم
              </Badge>
              <Badge
                className={cn(
                  "shrink-0 border-transparent text-[11px]",
                  row.status === "used"
                    ? "bg-muted text-muted-foreground"
                    : "bg-success text-success-foreground",
                )}
              >
                {row.status === "used" ? "مستعمل" : "غير مستعمل"}
              </Badge>
              <button
                type="button"
                onClick={() => onCopy(row.code)}
                aria-label={`نسخ الرمز ${row.code}`}
                className="grid size-8 shrink-0 place-items-center rounded-lg border outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                {justCopied === row.code ? (
                  <Check className="size-4 text-success" aria-hidden />
                ) : (
                  <Copy className="size-4" aria-hidden />
                )}
              </button>
              {row.status === "unused" ? (
                <button
                  type="button"
                  onClick={() => onDelete(row.id)}
                  aria-label={`حذف الرمز ${row.code}`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg border text-destructive outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}
