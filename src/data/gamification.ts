import type { LeaderboardEntry } from "@/lib/gamification";

/**
 * Sample gamification content shown until real accounts exist.
 * Everything here is illustrative and labelled as such in the interface
 * (see `SampleTag`); it only fills the leaderboard / challenge so those
 * screens never look broken while empty.
 */

/** Fallback peers for the weekly leaderboard when no real classmates exist yet. */
export const sampleLeaderboardPeers: LeaderboardEntry[] = [
  { id: "peer-1", name: "يوسف العلوي", levelId: "b2", weeklyXp: 1240, isPro: true },
  { id: "peer-2", name: "مريم بنعمر", levelId: "b2", weeklyXp: 980 },
  { id: "peer-3", name: "سلمى الرازي", levelId: "b2", weeklyXp: 760, isPro: true },
  { id: "peer-4", name: "آدم الحسني", levelId: "b2", weeklyXp: 610 },
  { id: "peer-5", name: "خديجة مرابط", levelId: "b2", weeklyXp: 540 },
  { id: "peer-6", name: "حمزة التازي", levelId: "b2", weeklyXp: 430 },
  { id: "peer-7", name: "نور الهدى العلمي", levelId: "b2", weeklyXp: 370, isPro: true },
  { id: "peer-8", name: "أيوب الفاسي", levelId: "b2", weeklyXp: 300 },
  { id: "peer-9", name: "سارة بناني", levelId: "b2", weeklyXp: 240 },
  { id: "peer-10", name: "إلياس الشرقاوي", levelId: "b2", weeklyXp: 180 },
  { id: "peer-b1-1", name: "ريم الإدريسي", levelId: "b1", weeklyXp: 910, isPro: true },
  { id: "peer-b1-2", name: "عمر بنيس", levelId: "b1", weeklyXp: 720 },
  { id: "peer-b1-3", name: "ليلى الحداوي", levelId: "b1", weeklyXp: 555 },
  { id: "peer-b1-4", name: "سفيان الوزاني", levelId: "b1", weeklyXp: 410 },
  { id: "peer-b1-5", name: "هبة الرامي", levelId: "b1", weeklyXp: 330 },
  { id: "peer-c3-1", name: "أمين الصقلي", levelId: "c3", weeklyXp: 640 },
  { id: "peer-c3-2", name: "دنيا الحسني", levelId: "c3", weeklyXp: 520, isPro: true },
  { id: "peer-c3-3", name: "طارق العلمي", levelId: "c3", weeklyXp: 455 },
  { id: "peer-c3-4", name: "مروى بنعيسى", levelId: "c3", weeklyXp: 290 },
  { id: "peer-p6-1", name: "ياسين العلوي", levelId: "p6", weeklyXp: 380 },
  { id: "peer-p6-2", name: "فرح بناني", levelId: "p6", weeklyXp: 265 },
  { id: "peer-p6-3", name: "زياد التازي", levelId: "p6", weeklyXp: 190 },
];

export interface ChallengeQuestion {
  subject: string;
  question: string;
  expression?: string;
  options: string[];
  correctIndex: number;
}

/** Built-in question bank for the 60-second challenge and daily quiz. */
export const challengeQuestions: ChallengeQuestion[] = [
  {
    subject: "الرياضيات",
    question: "ما هو حل المعادلة التالية؟",
    expression: "2x + 6 = 14",
    options: ["x = 2", "x = 4", "x = 6", "x = 8"],
    correctIndex: 1,
  },
  {
    subject: "الرياضيات",
    question: "ما قيمة 15% من 200؟",
    options: ["20", "25", "30", "35"],
    correctIndex: 2,
  },
  {
    subject: "الفيزياء والكيمياء",
    question: "ما وحدة قياس شدة التيار الكهربائي؟",
    options: ["الفولت", "الأوم", "الأمبير", "الواط"],
    correctIndex: 2,
  },
  {
    subject: "علوم الحياة والأرض",
    question: "ما العضو المسؤول عن ضخ الدم في جسم الإنسان؟",
    options: ["الكبد", "القلب", "الكلية", "الرئة"],
    correctIndex: 1,
  },
  {
    subject: "اللغة الفرنسية",
    question: "Comment dit-on «كتاب» en français ?",
    options: ["un cahier", "un livre", "un stylo", "une table"],
    correctIndex: 1,
  },
  {
    subject: "اللغة الإنجليزية",
    question: "What is the past tense of «go»?",
    options: ["goed", "went", "gone to", "going"],
    correctIndex: 1,
  },
  {
    subject: "الرياضيات",
    question: "ما هو مربع العدد 9؟",
    options: ["72", "81", "99", "18"],
    correctIndex: 1,
  },
  {
    subject: "التربية الإسلامية",
    question: "في أي شهر يصوم المسلمون؟",
    options: ["شعبان", "رمضان", "شوال", "ذو الحجة"],
    correctIndex: 1,
  },
];
