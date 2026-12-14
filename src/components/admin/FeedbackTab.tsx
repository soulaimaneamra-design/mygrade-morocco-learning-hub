/**
 * Tab 5 — آراء التلاميذ (Feedback inbox).
 * Lists student feedback (open first), marks resolved / reopens. The
 * `status` column lives in app code until the SQL migration adds it —
 * see supabase_full_setup.sql.
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MessageSquareHeart, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  ErrorBanner,
  LoadingRows,
  fmtDate,
} from "@/components/admin/admin-shared";
import {
  fetchFeedback,
  resolveFeedback,
  reopenFeedback,
} from "@/lib/mygrade-admin";
import { cn } from "@/lib/utils";

export function FeedbackTab() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"open" | "all">("open");

  const query = useQuery({ queryKey: ["admin", "feedback"], queryFn: fetchFeedback });
  const rows = query.data ?? [];
  const visible = filter === "open" ? rows.filter((r) => r.status === "open") : rows;
  const openCount = rows.filter((r) => r.status === "open").length;

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "feedback"] });

  const resolveMut = useMutation({
    mutationFn: (id: string) => resolveFeedback(id),
    onSuccess: () => {
      toast.success("وُسّمت الرسالة كمُعالجة.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر التحديث."),
  });

  const reopenMut = useMutation({
    mutationFn: (id: string) => reopenFeedback(id),
    onSuccess: () => {
      toast.success("أُعيد فتح الرسالة.");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر التحديث."),
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={filter === "open" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("open")}
          className="rounded-full"
        >
          غير المعالجة ({openCount})
        </Button>
        <Button
          type="button"
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
          className="rounded-full"
        >
          الكل ({rows.length})
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => query.refetch()}
          disabled={query.isFetching}
          className="ms-auto"
        >
          <RefreshCw className={cn("size-4", query.isFetching && "animate-spin")} aria-hidden />
          تحديث
        </Button>
      </div>

      {query.isPending ? (
        <LoadingRows label="جارٍ تحميل آراء التلاميذ…" />
      ) : query.error ? (
        <ErrorBanner message={query.error instanceof Error ? query.error.message : "تعذّر تحميل الآراء."} />
      ) : visible.length === 0 ? (
        <EmptyState>
          {filter === "open"
            ? "لا رسائل غير معالجة — كل شيء مُراجَع. 🎉"
            : "لا آراء بعد. ستظهر هنا رسائل نموذج «أرسل رأيك» فور وصولها."}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {visible.map((fb) => (
            <article key={fb.id} className="rounded-2xl border bg-card p-4 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <MessageSquareHeart className="size-4 text-primary" aria-hidden />
                <span className="font-semibold">
                  {fb.senderLabel ?? (fb.userId ? fb.userId.slice(0, 8) + "…" : "زائر")}
                </span>
                {fb.category ? (
                  <Badge variant="outline" className="text-[11px]">
                    {fb.category}
                  </Badge>
                ) : null}
                {fb.status === "resolved" ? (
                  <Badge className="border-transparent bg-success text-[11px] text-success-foreground">
                    مُعالجة
                  </Badge>
                ) : (
                  <Badge className="border-transparent bg-warning text-[11px] text-warning-foreground">
                    جديدة
                  </Badge>
                )}
                <span className="ms-auto text-[11px] text-muted-foreground">{fmtDate(fb.createdAt)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{fb.message}</p>
              {fb.status === "resolved" && fb.resolvedAt ? (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  عُولجت في: {fmtDate(fb.resolvedAt)}
                </p>
              ) : null}
              <div className="mt-3">
                {fb.status === "open" ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={resolveMut.isPending}
                    onClick={() => resolveMut.mutate(fb.id)}
                    className="rounded-xl bg-success text-success-foreground hover:bg-success/90"
                  >
                    <CheckCircle2 className="size-4" aria-hidden />
                    وضع علامة مُعالجة
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={reopenMut.isPending}
                    onClick={() => reopenMut.mutate(fb.id)}
                    className="rounded-xl"
                  >
                    <RotateCcw className="size-4" aria-hidden />
                    إعادة فتح
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}