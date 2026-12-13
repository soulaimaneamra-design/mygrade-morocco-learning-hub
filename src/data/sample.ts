import type { Subject } from "@/lib/grades";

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


/** Starting point for the grade calculator.
 * Coefficients vary by level and track, so every value is editable.
 * Default: common core suitable for any level until user selects their level/stream.
 */
export const starterSubjects: Subject[] = [
  { id: "ar", name: "اللغة العربية", coefficient: "4", grades: ["", ""] },
  { id: "fr", name: "اللغة الفرنسية", coefficient: "4", grades: ["", ""] },
  { id: "math", name: "الرياضيات", coefficient: "4", grades: ["", ""] },
  { id: "pc", name: "الفيزياء والكيمياء", coefficient: "4", grades: ["", ""] },
  { id: "svt", name: "علوم الحياة والأرض", coefficient: "3", grades: ["", ""] },
];

export interface LibraryItem {
  id: string;
  subject: string;
  title: string;
  detail: string;
}

export const sampleLessons: LibraryItem[] = [
  { id: "l1", subject: "الرياضيات", title: "المعادلات والمتراجحات", detail: "الثالثة إعدادي" },
  { id: "l2", subject: "الفيزياء والكيمياء", title: "التيار الكهربائي المتناوب", detail: "الثالثة إعدادي" },
  { id: "l3", subject: "اللغة العربية", title: "الجملة الاسمية والجملة الفعلية", detail: "السادس ابتدائي" },
  { id: "l4", subject: "علوم الحياة والأرض", title: "الاستهلاك والتنفس الخلوي", detail: "الثانية باكالوريا" },
];

export const sampleExams: LibraryItem[] = [
  { id: "e1", subject: "الرياضيات", title: "الامتحان الوطني الموحد", detail: "الثانية باكالوريا · علوم فيزيائية" },
  { id: "e2", subject: "اللغة الفرنسية", title: "الامتحان الجهوي الموحد", detail: "الأولى باكالوريا" },
  { id: "e3", subject: "الرياضيات", title: "الامتحان الجهوي الموحد", detail: "الثالثة إعدادي" },
  { id: "e4", subject: "الفيزياء والكيمياء", title: "فرض محروس رقم 1", detail: "الجذع المشترك" },
];

export const assistantSuggestions: string[] = [
  "اشرح لي مبرهنة فيثاغورس",
  "كيف أراجع للامتحان الجهوي؟",
  "لخّص لي درس التنفس الخلوي",
];
