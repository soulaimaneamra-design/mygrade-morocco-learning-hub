import {
  BookOpen,
  Calculator,
  CalendarDays,
  Crown,
  FileText,
  NotebookPen,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { NavPath } from "./navigation";

/**
 * "ready"   = works now on the device (nothing is saved permanently).
 * "soon"    = not built yet, can work on the device alone.
 * "backend" = not built yet, needs accounts / stored data / an AI service.
 */
export type FeatureStatus = "ready" | "soon" | "backend";

export type StudyTab = "lessons" | "exams" | "planner" | "notebook" | "calculator";

export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  to: NavPath;
  /** Opens a specific tab of the study page. */
  tab?: StudyTab;
  status: FeatureStatus;
  keywords: string[];
}

export const features: Feature[] = [
  {
    id: "grade-calculator",
    title: "حاسبة المعدل",
    description: "احسب معدلك حسب المواد والمعاملات.",
    icon: Calculator,
    to: "/grades",
    status: "ready",
    keywords: ["نقط", "معدل", "معامل", "حساب", "grades"],
  },
  {
    id: "lessons",
    title: "مكتبة الدروس",
    description: "دروس مرتبة حسب المستوى والمادة.",
    icon: BookOpen,
    to: "/study",
    tab: "lessons",
    status: "ready",
    keywords: ["درس", "دروس", "ملخصات", "lessons"],
  },
  {
    id: "exams",
    title: "مكتبة الامتحانات",
    description: "فروض وامتحانات سابقة مع التصحيح.",
    icon: FileText,
    to: "/study",
    tab: "exams",
    status: "ready",
    keywords: ["امتحان", "فروض", "وطني", "جهوي", "exams"],
  },
  {
    id: "assistant",
    title: "المساعد الذكي",
    description: "اسأل واحصل على شرح مبسط.",
    icon: Sparkles,
    to: "/assistant",
    status: "ready",
    keywords: ["ذكاء", "اصطناعي", "شرح", "سؤال", "ai"],
  },
  {
    id: "planner",
    title: "مخطط المراجعة",
    description: "نظّم أوقات المراجعة والفروض.",
    icon: CalendarDays,
    to: "/study",
    tab: "planner",
    status: "ready",
    keywords: ["جدول", "تخطيط", "مراجعة", "وقت", "planner"],
  },
  {
    id: "notebook",
    title: "الدفتر الرقمي",
    description: "دوّن ملاحظاتك وملخصاتك.",
    icon: NotebookPen,
    to: "/study",
    tab: "notebook",
    status: "ready",
    keywords: ["ملاحظات", "دفتر", "تدوين", "notes"],
  },
  {
    id: "rewards-leaderboard",
    title: "لوحة الشرف والمكافآت",
    description: "اجمع نقاط الخبرة، تصدر زملاءك واستبدل النقاط بأيام Pro.",
    icon: Trophy,
    to: "/rewards",
    status: "ready",
    keywords: ["نقاط", "شرف", "متصدرون", "دعوة", "pro", "xp", "مكافآت"],
  },
  {
    id: "pro-plans",
    title: "MyGrade Pro والباقات",
    description: "أسبوع الامتحان، الشهرية، الدورة والسنة الدراسية — مع تخفيضات العطل والدفع بالتعبئة المغربية.",
    icon: Crown,
    to: "/pro",
    status: "ready",
    keywords: ["pro", "باقة", "اشتراك", "تعبئة", "دفع", "سعر", "تخفيض", "plan"],
  },
];

export function filterFeatures(list: Feature[], query: string): Feature[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((f) =>
    [f.title, f.description, ...f.keywords].some((text) => text.toLowerCase().includes(q)),
  );
}
