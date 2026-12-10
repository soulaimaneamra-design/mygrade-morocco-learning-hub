/**
 * Sample content shown on the homepage until real data is connected.
 * Everything here is illustrative and labelled as such in the interface.
 */

export interface DailyQuestionData {
  subject: string;
  level: string;
  question: string;
  /** Shown left-to-right (formulas). */
  expression?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const sampleDailyQuestion: DailyQuestionData = {
  subject: "الرياضيات",
  level: "الثالثة إعدادي",
  question: "ما هو حل المعادلة التالية؟",
  expression: "2x + 6 = 14",
  options: ["x = 2", "x = 4", "x = 6", "x = 8"],
  correctIndex: 1,
  explanation: "نطرح 6 من الطرفين فنحصل على 2x = 8، ثم نقسم على 2 فنجد x = 4.",
};

export interface ProgressStat {
  label: string;
  value: string;
}

export interface SubjectProgress {
  subject: string;
  percent: number;
}

export const sampleProgressStats: ProgressStat[] = [
  { label: "دروس مكتملة", value: "12" },
  { label: "امتحانات منجزة", value: "3" },
  { label: "أيام متتالية", value: "5" },
];

export const sampleSubjectProgress: SubjectProgress[] = [
  { subject: "الرياضيات", percent: 70 },
  { subject: "الفيزياء والكيمياء", percent: 45 },
  { subject: "اللغة العربية", percent: 60 },
];
