export interface SchoolLevelGroup {
  label: string;
  levels: { id: string; label: string }[];
}

/** Moroccan school levels, primary to 2nd year Baccalaureate. */
export const schoolLevelGroups: SchoolLevelGroup[] = [
  {
    label: "التعليم الابتدائي",
    levels: [
      { id: "p1", label: "الأول ابتدائي" },
      { id: "p2", label: "الثاني ابتدائي" },
      { id: "p3", label: "الثالث ابتدائي" },
      { id: "p4", label: "الرابع ابتدائي" },
      { id: "p5", label: "الخامس ابتدائي" },
      { id: "p6", label: "السادس ابتدائي" },
    ],
  },
  {
    label: "التعليم الإعدادي",
    levels: [
      { id: "c1", label: "الأولى إعدادي" },
      { id: "c2", label: "الثانية إعدادي" },
      { id: "c3", label: "الثالثة إعدادي" },
    ],
  },
  {
    label: "التعليم الثانوي التأهيلي",
    levels: [
      { id: "tc", label: "الجذع المشترك" },
      { id: "b1", label: "الأولى باكالوريا" },
      { id: "b2", label: "الثانية باكالوريا" },
    ],
  },
];

export const weekDays = ["الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"];
