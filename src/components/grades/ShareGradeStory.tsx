import { useEffect, useRef, useState } from "react";
import { Download, ImageIcon, X } from "lucide-react";
import { curriculumLevelLabel, streamLabel } from "@/data/levels";
import { mentionFor, overallAverage } from "@/lib/grades";
import {
  STORY_HEIGHT,
  STORY_WIDTH,
  downloadStoryCard,
  drawStoryCard,
  type StoryCardData,
} from "@/lib/story-card";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";

/**
 * "مشاركة معدلي كصورة": renders the 1080x1920 Story card on a native
 * canvas (preview) and downloads the full-size PNG for Stories.
 */
export function ShareGradeStory() {
  const { subjects, profile, calculatedAverage } = useAppStore();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const average = calculatedAverage ?? overallAverage(subjects);
  const data: StoryCardData = {
    studentName: profile.name.trim(),
    levelLabel: profile.levelId ? curriculumLevelLabel(profile.levelId) : "المستوى الدراسي",
    streamLabel: profile.streamId ? streamLabel(profile.streamId) : null,
    average,
    mention: average === null ? null : mentionFor(average),
  };

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) {
      setError("Canvas غير مدعوم على هذا الجهاز");
      return;
    }
    drawStoryCard(ctx, data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, subjects, profile]);

  const download = async () => {
    setError(null);
    try {
      await downloadStoryCard(data);
    } catch {
      setError("تعذّر إنشاء الصورة. حاول مرة أخرى.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <ImageIcon className="size-4" aria-hidden />
        مشاركة معدلي كصورة
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-foreground/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="بطاقة مشاركة المعدل"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm space-y-3 rounded-3xl bg-card p-4 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">بطاقة القصة (Story)</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="grid size-9 place-items-center rounded-full text-muted-foreground outline-hidden hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              صورة عمودية <span dir="ltr">1080×1920</span> جاهزة لستوري واتساب وإنستغرام.
            </p>

            <canvas
              ref={canvasRef}
              width={STORY_WIDTH}
              height={STORY_HEIGHT}
              className="mx-auto aspect-[9/16] w-full max-w-[280px] rounded-2xl shadow-soft"
              aria-label="معاينة بطاقة المعدل"
            />

            {error ? (
              <p className="text-center text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              onClick={download}
              className={cn(
                "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground",
                "outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
              )}
            >
              <Download className="size-4" aria-hidden />
              تحميل الصورة PNG
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
