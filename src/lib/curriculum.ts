/**
 * Unified curriculum data source for MyGrade.
 *
 * Reads from Supabase tables `lessons`, `exams` and `app_settings` when they
 * exist and are reachable, and falls back to a rich built-in Moroccan
 * curriculum (levels, streams, subjects with official coefficients) otherwise.
 * Every reader is wrapped in try/catch so a missing table, an offline device or
 * a network error never breaks the UI — the built-in data is always authoritative
 * for subjects and coefficients.
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { LibraryItem } from "@/data/sample";
import {
  curriculumLevels,
  curriculumStreams,
  curriculumSubjects,
  schoolLevelGroups,
  streamsForLevel,
  subjectsFor,
  type CurriculumLevel,
  type CurriculumStream,
  type CurriculumSubject,
} from "@/data/levels";
import { officialExams } from "@/data/officialExams";

/* ------------------------------------------------------------------ */
/* Supabase client helper                                             */
/* ------------------------------------------------------------------ */

type RawRow = Record<string, unknown>;

/**
 * Reads a Supabase table. Tables `lessons`, `exams` and `app_settings` may not
 * exist in every project, so any error is surfaced to the caller rather than
 * thrown through React Query.
 */
async function fetchRawTable(table: string): Promise<RawRow[]> {
  try {
    const { data, error } = await (supabase as any)
      .from(table)
      .select("*")
      .order("position", { ascending: true });
    if (error) throw error;
    return (data ?? []) as RawRow[];
  } catch (err) {
    throw err instanceof Error ? err : new Error(String(err));
  }
}

/* ------------------------------------------------------------------ */
/* Normalisation                                                      */
/* ------------------------------------------------------------------ */

export interface CurriculumItem extends LibraryItem {
  levelId: string;
  streamId: string | null;
}

function normValue(row: RawRow, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") return String(value);
  }
  return null;
}

function normalizeItem(row: RawRow): CurriculumItem | null {
  const id = normValue(row, "id", "uuid", "_id");
  if (!id) return null;
  const streamId = normValue(row, "stream_id", "stream", "streamId");
  return {
    id,
    subject: normValue(row, "subject", "matiere", "materia", "subject_name") ?? "مادة",
    title: normValue(row, "title", "name", "Titre", "lesson_title") ?? "بدون عنوان",
    detail: normValue(row, "detail", "note", "description", "niveau", "level") ?? "",
    levelId: normValue(row, "level_id", "level", "niveau") ?? "",
    streamId: streamId === "" ? null : streamId,
  };
}

function matchesLevelStream(item: CurriculumItem, levelId?: string, streamId?: string): boolean {
  if (levelId && item.levelId !== levelId) return false;
  if (streamId && item.streamId !== streamId && item.streamId !== null) return false;
  return true;
}

/* ------------------------------------------------------------------ */
/* Built-in fallback content                                          */
/* ------------------------------------------------------------------ */

export const FALLBACK_LESSONS: CurriculumItem[] = [
  { id: "fl-1", subject: "الرياضيات", title: "المعادلات والمتراجحات", detail: "الثالثة إعدادي", levelId: "c3", streamId: null },
  { id: "fl-2", subject: "الفيزياء والكيمياء", title: "التيار الكهربائي المتناوب", detail: "الجذع مشترك", levelId: "tc", streamId: null },
  { id: "fl-3", subject: "اللغة العربية", title: "الجملة الاسمية والجملة الفعلية", detail: "السادس ابتدائي", levelId: "p6", streamId: null },
  { id: "fl-4", subject: "علوم الحياة والأرض", title: "التنفس والاستهلاك في الكائنات الحية", detail: "الثانية باكالوريا · علوم تجريبية", levelId: "b2", streamId: "stream-sciences-exp" },
  { id: "fl-5", subject: "التاريخ والجغرافيا", title: "الحركة الوطنية والمطلب الاستقلالي", detail: "الأولى باكالوريا · آداب", levelId: "b1", streamId: "stream-letters" },
  { id: "fl-6", subject: "اللغة الفرنسية", title: "التعبير الكتابي والقواعد", detail: "الرابع ابتدائي", levelId: "p4", streamId: null },
  { id: "fl-7", subject: "الرياضيات", title: "الاشتقاق ودلالته الهندسية", detail: "الثانية باكالوريا · علوم رياضية", levelId: "b2", streamId: "stream-sciences-math" },
  { id: "fl-8", subject: "علوم الاقتصاد والتدبير", title: "مبادئ المحاسبة والتدبير", detail: "الأولى باكالوريا · اقتصاد وتدبير", levelId: "b1", streamId: "stream-economics" },
  { id: "fl-9", subject: "علوم وتكنولوجيات", title: "الدوائر الإلكترونية والمنطق الرقمي", detail: "الثانية باكالوريا · تكنولوجيات", levelId: "b2", streamId: "stream-tech" },
  { id: "fl-10", subject: "اللغة الإنجليزية", title: "Present Simple and Daily Routines", detail: "السادس ابتدائي", levelId: "p6", streamId: null },
  { id: "fl-11", subject: "التربية الإسلامية", title: "سيرة النبي محمد صلى الله عليه وسلم", detail: "الخامس ابتدائي", levelId: "p5", streamId: null },
  { id: "fl-12", subject: "الفيزياء والكيمياء", title: "الحركة المستقيمة والمنحنية", detail: "الثالثة إعدادي", levelId: "c3", streamId: null },
];

export const FALLBACK_EXAMS: CurriculumItem[] = [
  { id: "fe-1", subject: "الرياضيات", title: "الامتحان الوطني الموحد", detail: "الثانية باكالوريا · علوم فيزيائية", levelId: "b2", streamId: "stream-sciences-exp" },
  { id: "fe-2", subject: "اللغة الفرنسية", title: "الامتحان الجهوي الموحد", detail: "الأولى باكالوريا", levelId: "b1", streamId: null },
  { id: "fe-3", subject: "الرياضيات", title: "الامتحان الجهوي الموحد", detail: "الثالثة إعدادي", levelId: "c3", streamId: null },
  { id: "fe-4", subject: "الفيزياء والكيمياء", title: "فرض محروس رقم 1", detail: "الجذع مشترك", levelId: "tc", streamId: null },
  { id: "fe-5", subject: "علوم الحياة والأرض", title: "اختبار مراجعة في التنفس الخلوي", detail: "الثانية باكالوريا · علوم تجريبية", levelId: "b2", streamId: "stream-sciences-exp" },
  { id: "fe-6", subject: "علوم الاقتصاد والتدبير", title: "امتحان علوم الاقتصاد والتدبير", detail: "الأولى باكالوريا · اقتصاد", levelId: "b1", streamId: "stream-economics" },
  { id: "fe-7", subject: "الرياضيات", title: "اختبار نهاية الوحدة في الجبر", detail: "السادس ابتدائي", levelId: "p6", streamId: null },
  { id: "fe-8", subject: "علوم وتكنولوجيات", title: "فرض مراقبة في تكنولوجيا الكهرباء", detail: "الثانية باكالوريا · تكنولوجيات", levelId: "b2", streamId: "stream-tech" },
  { id: "fe-9", subject: "اللغة العربية", title: "اختبار التعبير والإملاء", detail: "الثانية إعدادي", levelId: "c2", streamId: null },
  { id: "fe-10", subject: "اللغة الفرنسية", title: "الامتحان الإقليمي", detail: "الرابع ابتدائي", levelId: "p4", streamId: null },
];

/* ------------------------------------------------------------------ */
/* Supabase fetchers (with built-in fallback)                         */
/* ------------------------------------------------------------------ */

export async function fetchLessons(levelId?: string, streamId?: string): Promise<CurriculumItem[]> {
  try {
    const rows = await fetchRawTable("lessons");
    return rows
      .map(normalizeItem)
      .filter((item): item is CurriculumItem => item !== null)
      .filter((item) => matchesLevelStream(item, levelId, streamId));
  } catch {
    return FALLBACK_LESSONS.filter((item) => matchesLevelStream(item, levelId, streamId));
  }
}

export async function fetchExams(levelId?: string, streamId?: string): Promise<CurriculumItem[]> {
  try {
    const rows = await fetchRawTable("exams");
    const adminItems = rows
      .map(normalizeItem)
      .filter((item): item is CurriculumItem => item !== null)
      .filter((item) => matchesLevelStream(item, levelId, streamId));
    const builtIn = officialExams
      .filter((exam) => (!levelId || exam.levelId === levelId) && (!streamId || exam.streamId === null || exam.streamId === streamId))
      .map((exam) => ({
        id: exam.id,
        subject: exam.subject,
        title: exam.title,
        detail: exam.detail,
        levelId: exam.levelId,
        streamId: exam.streamId,
      }));
    return [...builtIn, ...adminItems];
  } catch {
    return officialExams
      .filter((exam) => (!levelId || exam.levelId === levelId) && (!streamId || exam.streamId === null || exam.streamId === streamId))
      .map((exam) => ({
        id: exam.id,
        subject: exam.subject,
        title: exam.title,
        detail: exam.detail,
        levelId: exam.levelId,
        streamId: exam.streamId,
      }));
  }
}

export interface AppSettings {
  isPro: boolean;
  dailyImageQuota: number;
}

export async function fetchAppSettings(): Promise<AppSettings> {
  try {
    const rows = await fetchRawTable("app_settings");
    const row = (rows[0] ?? {}) as RawRow;
    const isPro = Boolean(row.is_pro ?? row.pro ?? row.isPro ?? false);
    const quota = Number(row.daily_image_quota ?? row.dailyQuota ?? row.image_quota ?? row.quota ?? 10);
    return { isPro, dailyImageQuota: Number.isFinite(quota) ? quota : 10 };
  } catch {
    return { isPro: false, dailyImageQuota: 10 };
  }
}

/* ------------------------------------------------------------------ */
/* React Query hooks                                                  */
/* ------------------------------------------------------------------ */

const STALE_LONG = 1000 * 60 * 60 * 24; // 24h: curriculum structure rarely changes
const STALE_SHORT = 1000 * 60 * 30; // 30min: library items and settings

export function useLevels() {
  return useQuery({
    queryKey: ["curriculum", "levels"],
    queryFn: () => Promise.resolve(curriculumLevels as CurriculumLevel[]),
    staleTime: STALE_LONG,
  });
}

export function useStreams(levelId?: string) {
  return useQuery({
    queryKey: ["curriculum", "streams", levelId],
    queryFn: () => Promise.resolve(streamsForLevel(levelId ?? "") as CurriculumStream[]),
    enabled: !!levelId,
    staleTime: STALE_LONG,
  });
}

export function useSubjects(levelId?: string, streamId?: string) {
  return useQuery({
    queryKey: ["curriculum", "subjects", levelId, streamId ?? null],
    queryFn: () => Promise.resolve(subjectsFor(levelId ?? "", streamId ?? null) as CurriculumSubject[]),
    enabled: !!levelId,
    staleTime: STALE_LONG,
  });
}

export function useLessons(levelId?: string, streamId?: string) {
  return useQuery({
    queryKey: ["curriculum", "lessons", levelId ?? null, streamId ?? null],
    queryFn: () => fetchLessons(levelId, streamId),
    staleTime: STALE_SHORT,
  });
}

export function useExams(levelId?: string, streamId?: string) {
  return useQuery({
    queryKey: ["curriculum", "exams", levelId ?? null, streamId ?? null],
    queryFn: () => fetchExams(levelId, streamId),
    staleTime: STALE_SHORT,
  });
}

export function useAppSettings() {
  return useQuery({
    queryKey: ["curriculum", "settings"],
    queryFn: fetchAppSettings,
    staleTime: STALE_SHORT,
  });
}

export type { CurriculumLevel, CurriculumStream, CurriculumSubject, CurriculumItem };
export { schoolLevelGroups, curriculumLevels, curriculumStreams, curriculumSubjects };