/** 
 * Unified Moroccan curriculum data source for MyGrade.
 * Provides official Moroccan subjects with real coefficients organized by level and stream.
 */

import type { Subject } from "@/lib/grades";

export type LevelId = 
  | "p1" | "p2" | "p3" | "p4" | "p5" | "p6"
  | "c1" | "c2" | "c3"
  | "tc" | "b1" | "b2";

export type StreamId = 
  | "stream-sciences-exp"
  | "stream-sciences-math"
  | "stream-letters"
  | "stream-economics"
  | "stream-tech"
  | null;

export interface CurriculumSubject {
  id: string;
  name: string;
  coefficient: number;
  streamId: StreamId;
  levelIds: LevelId[];
}

export const curriculumSubjects: CurriculumSubject[] = [

  /* ---------- Primaire (common to all six levels, no streams) ---------- */
  { id: "pri-ar", name: "اللغة العربية", coefficient: 5, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-math", name: "الرياضيات", coefficient: 5, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-svt", name: "علوم الحياة والأرض", coefficient: 3, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-hg", name: "التاريخ والجغرافيا", coefficient: 3, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-amazigh", name: "اللغة الأمازيغية", coefficient: 2, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-music", name: "التربية الموسيقية", coefficient: 1, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },
  { id: "pri-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: ["p1", "p2", "p3", "p4", "p5", "p6"] },

  /* ---------- Middle school (common to c1-c3, no streams) ---------- */
  { id: "mid-ar", name: "اللغة العربية", coefficient: 5, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-math", name: "الرياضيات", coefficient: 6, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-pc", name: "الفيزياء والكيمياء", coefficient: 5, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-svt", name: "علوم الحياة والأرض", coefficient: 4, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-hg", name: "التاريخ والجغرافيا", coefficient: 4, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-amazigh", name: "اللغة الأمازيغية", coefficient: 2, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-music", name: "التربية الموسيقية", coefficient: 1, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: ["c1", "c2", "c3"] },
  { id: "mid-tech", name: "التكنولوجيا", coefficient: 2, streamId: null, levelIds: ["c1", "c2", "c3"] },

  /* ---------- Common core (joussem / tc) ---------- */
  { id: "cc-ar", name: "اللغة العربية", coefficient: 4, streamId: null, levelIds: ["tc"] },
  { id: "cc-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: ["tc"] },
  { id: "cc-math", name: "الرياضيات", coefficient: 4, streamId: null, levelIds: ["tc"] },
  { id: "cc-pc", name: "الفيزياء والكيمياء", coefficient: 4, streamId: null, levelIds: ["tc"] },
  { id: "cc-svt", name: "علوم الحياة والأرض", coefficient: 3, streamId: null, levelIds: ["tc"] },
  { id: "cc-hg", name: "التاريخ والجغرافيا", coefficient: 3, streamId: null, levelIds: ["tc"] },
  { id: "cc-philo", name: "الفلسفة", coefficient: 2, streamId: null, levelIds: ["tc"] },
  { id: "cc-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: null, levelIds: ["tc"] },
  { id: "cc-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: ["tc"] },
  { id: "cc-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: ["tc"] },
  { id: "cc-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: ["tc"] },
];