import { describe, expect, it } from "vitest";
import {
  STORY_COLORS,
  STORY_HEIGHT,
  STORY_WIDTH,
  drawStoryCard,
  formatAverage,
  storyHeadline,
  type StoryCardData,
} from "@/lib/story-card";

/** Minimal recording fake of CanvasRenderingContext2D. */
function fakeContext(width = STORY_WIDTH, height = STORY_HEIGHT) {
  const calls: { method: string; args: unknown[] }[] = [];
  const record =
    (method: string) =>
    (...args: unknown[]) => {
      calls.push({ method, args });
    };
  const ctx = {
    canvas: { width, height },
    fillStyle: "" as string | CanvasGradient,
    font: "",
    textAlign: "center",
    textBaseline: "middle",
    direction: "rtl" as CanvasDirection,
    beginPath: record("beginPath"),
    moveTo: record("moveTo"),
    arcTo: record("arcTo"),
    closePath: record("closePath"),
    arc: record("arc"),
    fill: record("fill"),
    fillRect: record("fillRect"),
    fillText: record("fillText"),
    createLinearGradient: (...args: unknown[]) => {
      calls.push({ method: "createLinearGradient", args });
      return { addColorStop: record("addColorStop") };
    },
    measureText: (text: string) => {
      calls.push({ method: "measureText", args: [text] });
      return { width: text.length * 40 };
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

const sample: StoryCardData = {
  studentName: "يوسف العلوي",
  levelLabel: "الثانية باكالوريا",
  streamLabel: "علوم تجريبية",
  average: 16.5,
  mention: "حسن جداً",
};

describe("story card formatting", () => {
  it("formats the average as X.XX / 20", () => {
    expect(formatAverage(16.5)).toBe("16.50 / 20");
    expect(formatAverage(null)).toBe("—");
  });

  it("builds the headline with the mention", () => {
    expect(storyHeadline(sample)).toBe("16.50 — حسن جداً");
    expect(storyHeadline({ ...sample, average: null, mention: null })).toBe("معدّلي العام");
  });
});

describe("drawStoryCard", () => {
  it("paints a vertical card with level/stream, average, mention and branding", () => {
    const { ctx, calls } = fakeContext();
    drawStoryCard(ctx, sample);

    const texts = calls.filter((c) => c.method === "fillText").map((c) => String(c.args[0]));
    expect(texts).toContain("MyGrade");
    expect(texts).toContain("16.50");
    expect(texts.join(" ")).toContain("حسن جداً");
    expect(texts.join(" ")).toContain("الثانية باكالوريا");
    expect(texts.join(" ")).toContain("علوم تجريبية");
    expect(texts.join(" ")).toContain("يوسف العلوي");

    // background + shapes actually painted
    expect(calls.some((c) => c.method === "fillRect")).toBe(true);
    expect(calls.some((c) => c.method === "createLinearGradient")).toBe(true);

    // vertical story aspect (1080 x 1920)
    expect(STORY_WIDTH).toBe(1080);
    expect(STORY_HEIGHT).toBe(1920);
    expect(STORY_HEIGHT).toBeGreaterThan(STORY_WIDTH);
    expect(STORY_COLORS.gold).toBeTruthy();
  });

  it("still draws without a mention or average", () => {
    const { ctx, calls } = fakeContext();
    drawStoryCard(ctx, { ...sample, average: null, mention: null, streamLabel: null });
    const texts = calls.filter((c) => c.method === "fillText").map((c) => String(c.args[0]));
    expect(texts).toContain("—");
    expect(texts.join(" ")).not.toContain("حسن جداً");
  });
});
