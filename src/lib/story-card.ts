/**
 * "My Grade" Story card drawn with the native HTML5 canvas (no libraries).
 *
 * A vertical 1080 x 1920 image sized for WhatsApp / Instagram Stories,
 * painted in the app's purple hero palette (see `--gradient-hero` in
 * `styles.css`) so the shared image looks like the product. `drawStoryCard`
 * only touches the canvas it is given, which keeps it unit-testable with a
 * fake 2D context.
 */

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

export interface StoryCardData {
  studentName: string;
  levelLabel: string;
  streamLabel: string | null;
  /** General average, e.g. 16.5 (null when no grades were entered). */
  average: number | null;
  /** Mention, e.g. "حسن جداً" (null when no average). */
  mention: string | null;
}

/** The palette of the purple hero gradient, mirrored from styles.css. */
export const STORY_COLORS = {
  gradientStart: "#5b21b6",
  gradientMid: "#7c3aed",
  gradientEnd: "#a855f7",
  soft: "rgba(255, 255, 255, 0.14)",
  softStrong: "rgba(255, 255, 255, 0.22)",
  onGradient: "#ffffff",
  onGradientMuted: "rgba(255, 255, 255, 0.85)",
  gold: "#fbbf24",
} as const;

/** "16.50 / 20" formatting used on the card (Latin digits, LTR). */
export function formatAverage(average: number | null): string {
  return average === null ? "—" : `${average.toFixed(2)} / 20`;
}

/** Headline under the logo, e.g. "16.50 — حسن جداً". */
export function storyHeadline(data: StoryCardData): string {
  if (data.average === null) return "معدّلي العام";
  return data.mention ? `${data.average.toFixed(2)} — ${data.mention}` : data.average.toFixed(2);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

/**
 * Paint the full Story card onto `ctx` (assumed sized 1080 x 1920).
 * Arabic is drawn with `direction = "rtl"`; numbers use LTR alignment.
 */
export function drawStoryCard(ctx: CanvasRenderingContext2D, data: StoryCardData): void {
  const { width: W, height: H } = ctx.canvas;
  const cx = W / 2;

  // Background: the hero gradient, tilted diagonally like bg-hero.
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, STORY_COLORS.gradientStart);
  gradient.addColorStop(0.55, STORY_COLORS.gradientMid);
  gradient.addColorStop(1, STORY_COLORS.gradientEnd);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Decorative translucent circles (top-start and bottom-end corners).
  ctx.fillStyle = STORY_COLORS.soft;
  ctx.beginPath();
  ctx.arc(W * 0.08, H * 0.07, 300, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W * 0.95, H * 0.9, 360, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = STORY_COLORS.softStrong;
  ctx.beginPath();
  ctx.arc(W * 0.9, H * 0.16, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W * 0.12, H * 0.82, 90, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Brand row (LTR): graduation-cap tile + "MyGrade".
  const brandY = 190;
  ctx.direction = "ltr";
  ctx.fillStyle = STORY_COLORS.onGradient;
  ctx.font = '700 84px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
  const brandWidth = ctx.measureText("MyGrade").width;
  const tile = 118;
  const gap = 28;
  const totalBrand = tile + gap + brandWidth;
  const tileX = cx - totalBrand / 2;
  roundRectPath(ctx, tileX, brandY - tile / 2, tile, tile, 34);
  ctx.fillStyle = STORY_COLORS.onGradient;
  ctx.fill();
  ctx.fillStyle = STORY_COLORS.gradientMid;
  ctx.font = `700 ${Math.round(tile * 0.52)}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillText("🎓", tileX + tile / 2, brandY + 4);
  ctx.textAlign = "left";
  ctx.fillStyle = STORY_COLORS.onGradient;
  ctx.font = '700 84px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText("MyGrade", tileX + tile + gap, brandY + 4);
  ctx.textAlign = "center";
  ctx.direction = "rtl";

  // Title + student.
  ctx.fillStyle = STORY_COLORS.onGradient;
  ctx.font = '700 96px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText("معدّلي العام", cx, 470);
  if (data.studentName.trim()) {
    ctx.font = '600 56px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillStyle = STORY_COLORS.onGradientMuted;
    ctx.fillText(data.studentName.trim(), cx, 570);
  }

  // Main card: level/stream, the big average and the mention.
  const cardX = 90;
  const cardY = 660;
  const cardW = W - cardX * 2;
  const cardH = 620;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 56);
  ctx.fillStyle = "rgba(255, 255, 255, 0.97)";
  ctx.fill();

  ctx.fillStyle = "#7c3aed";
  ctx.font = '600 54px "IBM Plex Sans Arabic", sans-serif';
  const levelLine = data.streamLabel ? `${data.levelLabel} · ${data.streamLabel}` : data.levelLabel;
  ctx.fillText(levelLine, cx, cardY + 105);

  ctx.direction = "ltr";
  ctx.fillStyle = "#2e1065";
  ctx.font = '700 230px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(data.average === null ? "—" : data.average.toFixed(2), cx, cardY + 315);
  ctx.font = '600 60px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillStyle = "rgba(46, 16, 101, 0.6)";
  ctx.fillText("/ 20", cx, cardY + 465);
  ctx.direction = "rtl";

  if (data.mention) {
    const pillW = 520;
    const pillH = 104;
    const pillX = cx - pillW / 2;
    const pillY = cardY + cardH - 150;
    roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = STORY_COLORS.gold;
    ctx.fill();
    ctx.fillStyle = "#451a03";
    ctx.font = '700 62px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(`🏅 ${data.mention}`, cx, pillY + pillH / 2 + 4);
  }

  // Footer call-to-action.
  ctx.fillStyle = STORY_COLORS.onGradient;
  ctx.font = '700 64px "Readex Pro", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText("احسب معدّلك في MyGrade", cx, H - 330);
  ctx.font = '500 44px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillStyle = STORY_COLORS.onGradientMuted;
  ctx.fillText("رفيقك الدراسي من الابتدائي إلى الثانية باكالوريا", cx, H - 240);
  ctx.direction = "ltr";
  ctx.font = '600 40px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText("mygrade.morocco", cx, H - 150);
  ctx.direction = "rtl";
}

/** Render the card off-screen and resolve with a PNG blob (native canvas). */
export function renderStoryCardPng(data: StoryCardData): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = STORY_WIDTH;
    canvas.height = STORY_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas غير مدعوم على هذا الجهاز"));
      return;
    }
    drawStoryCard(ctx, data);
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("تعذّر إنشاء الصورة"));
    }, "image/png");
  });
}

/**
 * Download the Story card image. Browsers without download support (e.g.
 * some in-app webviews) open it in a new tab instead.
 */
export async function downloadStoryCard(data: StoryCardData): Promise<void> {
  const blob = await renderStoryCardPng(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "mygrade-story.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
