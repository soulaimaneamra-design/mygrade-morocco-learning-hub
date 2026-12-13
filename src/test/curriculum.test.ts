import { describe, expect, it } from "vitest";
import {
  curriculumLevels,
  curriculumStreams,
  curriculumSubjects,
  schoolLevelGroups,
  streamsForLevel,
  defaultStream,
  subjectsFor,
  streamLabel,
  curriculumLevelLabel,
  hasStreams,
  isBacLevel,
  type CurriculumSubject,
} from "@/data/levels";

describe("Moroccan curriculum data", () => {
  it("covers all official grade levels from الأول ابتدائي to الثانية باكالوريا", () => {
    const labels = curriculumLevels.map((l) => l.label);
    expect(labels).toContain("الأول ابتدائي");
    expect(labels).toContain("السادس ابتدائي");
    expect(labels).toContain("الأولى إعدادي");
    expect(labels).toContain("الثانية إعدادي");
    expect(labels).toContain("الثالثة إعدادي");
    expect(labels).toContain("الجذع مشترك");
    expect(labels).toContain("الأولى باكالوريا");
    expect(labels).toContain("الثانية باكالوريا");
    expect(curriculumLevels).toHaveLength(12);
  });

  it("covers all baccalaureate streams", () => {
    const labels = curriculumStreams.map((s) => s.label);
    expect(labels).toContain("علوم تجريبية");
    expect(labels).toContain("علوم رياضية");
    expect(labels).toContain("آداب وعلوم إنسانية");
    expect(labels).toContain("علوم اقتصادية وتدبير");
    expect(labels).toContain("علوم وتكنولوجيات");
    expect(curriculumStreams).toHaveLength(5);
  });

  it("streams apply only to baccalaureate levels", () => {
    for (const stream of curriculumStreams) {
      expect(stream.appliesTo.every((id) => id === "b1" || id === "b2")).toBe(true);
    }
    expect(streamsForLevel("p1")).toHaveLength(0);
    expect(streamsForLevel("c3")).toHaveLength(0);
    expect(streamsForLevel("tc")).toHaveLength(0);
    expect(streamsForLevel("b1")).toHaveLength(5);
    expect(streamsForLevel("b2")).toHaveLength(5);
  });

  it("every subject carries a valid positive coefficient", () => {
    for (const subject of curriculumSubjects) {
      expect(subject.coefficient).toBeGreaterThan(0);
      expect(Number.isFinite(subject.coefficient)).toBe(true);
      expect(subject.name.trim().length).toBeGreaterThan(0);
    }
  });

  it("returns official subjects for every level and stream combination", () => {
    for (const level of curriculumLevels) {
      const withoutStream = subjectsFor(level.id, null);
      expect(withoutStream.length).toBeGreaterThan(0);
      for (const subject of withoutStream) {
        expect(subject.levelIds).toContain(level.id);
      }
      if (hasStreams(level.id)) {
        for (const stream of streamsForLevel(level.id)) {
          const withStream = subjectsFor(level.id, stream.id);
          expect(withStream.length).toBeGreaterThan(0);
          const streamSpecific = withStream.filter((s) => s.streamId === stream.id);
          expect(streamSpecific.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("resolves labels and defaults correctly", () => {
    expect(curriculumLevelLabel("p1")).toBe("الأول ابتدائي");
    expect(curriculumLevelLabel("b2")).toBe("الثانية باكالوريا");
    expect(streamLabel("stream-sciences-exp")).toBe("علوم تجريبية");
    expect(streamLabel(null)).toBe("غير محددة");
    expect(defaultStream("p1")).toBeNull();
    expect(defaultStream("b1")?.label).toBe("علوم تجريبية");
  });

  it("schoolLevelGroups keeps its existing shape", () => {
    const groups = schoolLevelGroups;
    expect(groups).toHaveLength(3);
    expect(groups[0].levels).toHaveLength(6);
    expect(groups[1].levels).toHaveLength(3);
    expect(groups[2].levels).toHaveLength(3);
  });

  it("subjectsFor returns [] for an unknown level", () => {
    expect(subjectsFor("unknown-level", null)).toEqual([]);
  });
});

describe("subject coefficients by stream (spot checks)", () => {
  const byStream = (
    levelId: string,
    streamId: string | null,
    name: string,
  ): CurriculumSubject | undefined =>
    subjectsFor(levelId, streamId).find((s) => s.name === name && s.streamId === streamId);

  it("العلوم التجريبية: الرياضيات 5، الفيزياء والكيمياء 7، علوم الحياة والأرض 7", () => {
    expect(byStream("b1", "stream-sciences-exp", "الرياضيات")?.coefficient).toBe(5);
    expect(byStream("b1", "stream-sciences-exp", "الفيزياء والكيمياء")?.coefficient).toBe(7);
    expect(byStream("b2", "stream-sciences-exp", "علوم الحياة والأرض")?.coefficient).toBe(7);
  });

  it("العلوم الرياضية: الرياضيات 9", () => {
    expect(byStream("b2", "stream-sciences-math", "الرياضيات")?.coefficient).toBe(9);
  });

  it("الآداب وعلوم إنسانية: اللغة العربية 9، التاريخ والجغرافيا 6", () => {
    expect(byStream("b1", "stream-letters", "اللغة العربية")?.coefficient).toBe(9);
    expect(byStream("b2", "stream-letters", "التاريخ والجغرافيا")?.coefficient).toBe(6);
  });

  it("العلوم الاقتصادية والتدبير: علوم الاقتصاد والتدبير 9، المحاسبة 7", () => {
    expect(byStream("b1", "stream-economics", "علوم الاقتصاد والتدبير")?.coefficient).toBe(9);
    expect(byStream("b2", "stream-economics", "المحاسبة")?.coefficient).toBe(7);
  });

  it("العلوم والتكنولوجيات: علوم وتكنولوجيات 9", () => {
    expect(byStream("b2", "stream-tech", "علوم وتكنولوجيات")?.coefficient).toBe(9);
  });

  it("الجذع مشترك والمراحل المشتركة تحمل معاملات غير منسوبة لشعبة", () => {
    expect(byStream("tc", null, "الفلسفة")?.coefficient).toBe(2);
    expect(byStream("p6", null, "اللغة العربية")?.coefficient).toBe(5);
  });
});
