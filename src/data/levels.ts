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
      { id: "tc", label: "الجذع مشترك" },
      { id: "b1", label: "الأولى باكالوريا" },
      { id: "b2", label: "الثانية باكالوريا" },
    ],
  },
];

export const weekDays = ["الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"];

/** Flat list of all official levels (derived from schoolLevelGroups). */
export const curriculumLevels: CurriculumLevelItem[] = schoolLevelGroups.flatMap((group) =>
  group.levels.map((level) => ({ id: level.id, label: level.label })),
);

/* ------------------------------------------------------------------ */
/* Curriculum: streams and subjects with Moroccan coefficients        */
/* ------------------------------------------------------------------ */

export type CurriculumCycle = "primary" | "middle" | "common" | "bac";

export interface CurriculumStream {
  id: string;
  label: string;
  /** level ids this stream is available for (bac levels only). */
  appliesTo: string[];
}

export const moroccanBranchesByLevel: Record<string, { id: string; label: string }[]> = {
  tc: [
    { id: "tc-scientific", label: "الجذع المشترك العلمي" },
    { id: "tc-original", label: "الجذع المشترك للتعليم الأصيل" },
    { id: "tc-humanities", label: "الجذع المشترك للآداب والعلوم الإنسانية" },
    { id: "tc-tech", label: "الجذع المشترك التكنولوجي" },
  ],
  b1: [
    { id: "b1-exp", label: "العلوم التجريبية" },
    { id: "b1-math", label: "العلوم الرياضية" },
    { id: "b1-economics", label: "العلوم الاقتصادية والتدبير" },
    { id: "b1-letters", label: "الآداب والعلوم الإنسانية" },
    { id: "b1-tech-elec", label: "العلوم والتكنولوجيات الكهربائية" },
    { id: "b1-tech-mech", label: "العلوم والتكنولوجيات الميكانيكية" },
  ],
  b2: [
    { id: "b2-pc", label: "مسلك العلوم الفيزيائية (PC)" },
    { id: "b2-svt", label: "مسلك علوم الحياة والأرض (SVT)" },
    { id: "b2-agri", label: "مسلك العلوم الزراعية" },
    { id: "b2-math-a", label: "العلوم الرياضية أ" },
    { id: "b2-math-b", label: "العلوم الرياضية ب" },
    { id: "b2-economics", label: "العلوم الاقتصادية" },
    { id: "b2-accounting", label: "علوم التدبير المحاسباتي" },
    { id: "b2-letters", label: "الآداب" },
    { id: "b2-humanities", label: "العلوم الإنسانية" },
  ],
};

export function branchesForLevel(levelId: string): { id: string; label: string }[] {
  return moroccanBranchesByLevel[levelId] ?? [];
}

export function localizeLevelLabel(levelId: string, locale: "ar" | "fr" | "en"): string {
  const arabic = curriculumLevels.find((level) => level.id === levelId)?.label ?? levelId;
  if (locale === "ar") return arabic;
  const en: Record<string, string> = {
    p1:"1st Primary",p2:"2nd Primary",p3:"3rd Primary",p4:"4th Primary",p5:"5th Primary",p6:"6th Primary",
    c1:"1st Middle",c2:"2nd Middle",c3:"3rd Middle",tc:"Common Core",b1:"1st Year Baccalaureate",b2:"2nd Year Baccalaureate",
  };
  const fr: Record<string, string> = {
    p1:"1ère primaire",p2:"2ème primaire",p3:"3ème primaire",p4:"4ème primaire",p5:"5ème primaire",p6:"6ème primaire",
    c1:"1ère collège",c2:"2ème collège",c3:"3ème collège",tc:"Tronc commun",b1:"1ère Bac",b2:"2ème Bac",
  };
  return locale === "fr" ? (fr[levelId] ?? arabic) : (en[levelId] ?? arabic);
}

export function localizeBranchLabel(branchId: string, locale: "ar" | "fr" | "en"): string {
  const branch = Object.values(moroccanBranchesByLevel).flat().find((item) => item.id === branchId);
  if (!branch) return branchId;
  if (locale === "ar") return branch.label;
  const fr: Record<string,string> = {
    "tc-scientific":"Tronc commun scientifique","tc-original":"Tronc commun de l'éducation islamique","tc-humanities":"Tronc commun lettres et sciences humaines","tc-tech":"Tronc commun technologique",
    "b1-exp":"Sciences expérimentales","b1-math":"Sciences mathématiques","b1-economics":"Sciences économiques et gestion","b1-letters":"Lettres et sciences humaines","b1-tech-elec":"Technologies électriques","b1-tech-mech":"Technologies mécaniques",
    "b2-pc":"Sciences physiques (PC)","b2-svt":"Sciences de la vie et de la Terre (SVT)","b2-agri":"Sciences agricoles","b2-math-a":"Sciences mathématiques A","b2-math-b":"Sciences mathématiques B","b2-economics":"Sciences économiques","b2-accounting":"Gestion comptable","b2-letters":"Lettres","b2-humanities":"Sciences humaines",
  };
  const en: Record<string,string> = {
    "tc-scientific":"Common Core Sciences","tc-original":"Common Core Islamic Education","tc-humanities":"Common Core Humanities","tc-tech":"Common Core Technology",
    "b1-exp":"Experimental Sciences","b1-math":"Mathematical Sciences","b1-economics":"Economics and Management","b1-letters":"Humanities","b1-tech-elec":"Electrical Technologies","b1-tech-mech":"Mechanical Technologies",
    "b2-pc":"Physical Sciences (PC)","b2-svt":"Life and Earth Sciences (SVT)","b2-agri":"Agricultural Sciences","b2-math-a":"Mathematics A","b2-math-b":"Mathematics B","b2-economics":"Economics","b2-accounting":"Accounting","b2-letters":"Literature","b2-humanities":"Human Sciences",
  };
  return locale === "fr" ? (fr[branchId] ?? branch.label) : (en[branchId] ?? branch.label);
}

export interface CurriculumSubject {
  id: string;
  name: string;
  /** Moroccan official coefficient (المعامل). */
  coefficient: number;
  /** null = common to every stream of the applicable levels. */
  streamId: string | null;
  /** level ids this subject is taught in. */
  levelIds: string[];
}

const primaryIds = ["p1", "p2", "p3", "p4", "p5", "p6"];
const middleIds = ["c1", "c2", "c3"];

/* ---------- primary (common to all six levels) ---------- */
const primaryCommon: CurriculumSubject[] = [
  { id: "pri-ar", name: "اللغة العربية", coefficient: 5, streamId: null, levelIds: primaryIds },
  { id: "pri-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: primaryIds },
  { id: "pri-math", name: "الرياضيات", coefficient: 5, streamId: null, levelIds: primaryIds },
  { id: "pri-svt", name: "علوم الحياة والأرض", coefficient: 3, streamId: null, levelIds: primaryIds },
  { id: "pri-hg", name: "التاريخ والجغرافيا", coefficient: 3, streamId: null, levelIds: primaryIds },
  { id: "pri-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: primaryIds },
  { id: "pri-amazigh", name: "اللغة الأمازيغية", coefficient: 2, streamId: null, levelIds: primaryIds },
  { id: "pri-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: primaryIds },
  { id: "pri-music", name: "التربية الموسيقية", coefficient: 1, streamId: null, levelIds: primaryIds },
  { id: "pri-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: primaryIds },
];

/* ---------- middle school ---------- */
const middleCommon: CurriculumSubject[] = [
  { id: "mid-ar", name: "اللغة العربية", coefficient: 5, streamId: null, levelIds: middleIds },
  { id: "mid-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: middleIds },
  { id: "mid-math", name: "الرياضيات", coefficient: 6, streamId: null, levelIds: middleIds },
  { id: "mid-pc", name: "الفيزياء والكيمياء", coefficient: 5, streamId: null, levelIds: middleIds },
  { id: "mid-svt", name: "علوم الحياة والأرض", coefficient: 4, streamId: null, levelIds: middleIds },
  { id: "mid-hg", name: "التاريخ والجغرافيا", coefficient: 4, streamId: null, levelIds: middleIds },
  { id: "mid-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: null, levelIds: middleIds },
  { id: "mid-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: middleIds },
  { id: "mid-amazigh", name: "اللغة الأمازيغية", coefficient: 2, streamId: null, levelIds: middleIds },
  { id: "mid-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: middleIds },
  { id: "mid-music", name: "التربية الموسيقية", coefficient: 1, streamId: null, levelIds: middleIds },
  { id: "mid-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: middleIds },
  { id: "mid-tech", name: "التكنولوجيا", coefficient: 2, streamId: null, levelIds: middleIds },
];

/* ---------- common core (الجذع المشترك) ---------- */
const commonCore: CurriculumSubject[] = [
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

/* Shared core subjects for every baccalaureate stream. */
const bacCommon: CurriculumSubject[] = [
  { id: "bac-ar", name: "اللغة العربية", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] },
  { id: "bac-fr", name: "اللغة الفرنسية", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] },
  { id: "bac-philo", name: "الفلسفة", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] },
  { id: "bac-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] },
  { id: "bac-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: ["b1", "b2"] },
];

const streamBacSubjects: Record<string, CurriculumSubject[]> = {
  "stream-sciences-exp": [
    { id: "exp-math", name: "الرياضيات", coefficient: 5, streamId: "stream-sciences-exp", levelIds: ["b1", "b2"] },
    { id: "exp-pc", name: "الفيزياء والكيمياء", coefficient: 7, streamId: "stream-sciences-exp", levelIds: ["b1", "b2"] },
    { id: "exp-svt", name: "علوم الحياة والأرض", coefficient: 7, streamId: "stream-sciences-exp", levelIds: ["b1", "b2"] },
  ],
  "stream-sciences-math": [
    { id: "ms-math", name: "الرياضيات", coefficient: 9, streamId: "stream-sciences-math", levelIds: ["b1", "b2"] },
    { id: "ms-pc", name: "الفيزياء والكيمياء", coefficient: 7, streamId: "stream-sciences-math", levelIds: ["b1", "b2"] },
    { id: "ms-svt", name: "علوم الحياة والأرض", coefficient: 3, streamId: "stream-sciences-math", levelIds: ["b1", "b2"] },
  ],
  "stream-letters": [
    { id: "let-ar", name: "اللغة العربية", coefficient: 9, streamId: "stream-letters", levelIds: ["b1", "b2"] },
    { id: "let-fr", name: "اللغة الفرنسية", coefficient: 6, streamId: "stream-letters", levelIds: ["b1", "b2"] },
    { id: "let-philo", name: "الفلسفة", coefficient: 6, streamId: "stream-letters", levelIds: ["b1", "b2"] },
    { id: "let-hg", name: "التاريخ والجغرافيا", coefficient: 6, streamId: "stream-letters", levelIds: ["b1", "b2"] },
    { id: "let-en", name: "اللغة الإنجليزية", coefficient: 4, streamId: "stream-letters", levelIds: ["b1", "b2"] },
    { id: "let-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: "stream-letters", levelIds: ["b1", "b2"] },
  ],
  "stream-economics": [
    { id: "eco-ar", name: "اللغة العربية", coefficient: 4, streamId: "stream-economics", levelIds: ["b1", "b2"] },
    { id: "eco-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: "stream-economics", levelIds: ["b1", "b2"] },
    { id: "eco-philo", name: "الفلسفة", coefficient: 4, streamId: "stream-economics", levelIds: ["b1", "b2"] },
    { id: "eco-math", name: "الرياضيات", coefficient: 5, streamId: "stream-economics", levelIds: ["b1", "b2"] },
    { id: "eco-mgmt", name: "علوم الاقتصاد والتدبير", coefficient: 9, streamId: "stream-economics", levelIds: ["b1", "b2"] },
    { id: "eco-acct", name: "المحاسبة", coefficient: 7, streamId: "stream-economics", levelIds: ["b1", "b2"] },
    { id: "eco-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: "stream-economics", levelIds: ["b1", "b2"] },
    { id: "eco-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: "stream-economics", levelIds: ["b1", "b2"] },
  ],
  "stream-tech": [
    { id: "tech-ar", name: "اللغة العربية", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] },
    { id: "tech-fr", name: "اللغة الفرنسية", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] },
    { id: "tech-philo", name: "الفلسفة", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] },
    { id: "tech-math", name: "الرياضيات", coefficient: 5, streamId: "stream-tech", levelIds: ["b1", "b2"] },
    { id: "tech-pc", name: "الفيزياء والكيمياء", coefficient: 5, streamId: "stream-tech", levelIds: ["b1", "b2"] },
    { id: "tech-spec", name: "علوم وتكنولوجيات", coefficient: 9, streamId: "stream-tech", levelIds: ["b1", "b2"] },
    { id: "tech-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] },
    { id: "tech-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: "stream-tech", levelIds: ["b1", "b2"] },
  ],
};

export const curriculumStreams: CurriculumStream[] = [
  { id: "stream-sciences-exp", label: "علوم تجريبية", appliesTo: ["b1", "b2"] },
  { id: "stream-sciences-math", label: "علوم رياضية", appliesTo: ["b1", "b2"] },
  { id: "stream-letters", label: "آداب وعلوم إنسانية", appliesTo: ["b1", "b2"] },
  { id: "stream-economics", label: "علوم اقتصادية وتدبير", appliesTo: ["b1", "b2"] },
  { id: "stream-tech", label: "علوم وتكنولوجيات", appliesTo: ["b1", "b2"] },
];

export const curriculumSubjects: CurriculumSubject[] = [
  ...primaryCommon,
  ...middleCommon,
  ...commonCore,
  ...bacCommon.map((s) => ({ ...s, streamId: null } as CurriculumSubject)),
  ...Object.values(streamBacSubjects).flat(),
];

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const cycleOf = (levelId: string): CurriculumCycle =>
  primaryIds.includes(levelId) ? "primary" : middleIds.includes(levelId) ? "middle" : levelId === "tc" ? "common" : "bac";

export function schoolLevelGroupsWithCycles(): { label: string; levels: { id: string; label: string }[]; cycle: CurriculumCycle }[] {
  return [
    { label: "التعليم الابتدائي", levels: primaryIds.map((id) => ({ id, label: curriculumLevelLabel(id) })), cycle: "primary" },
    { label: "التعليم الإعدادي", levels: middleIds.map((id) => ({ id, label: curriculumLevelLabel(id) })), cycle: "middle" },
    { label: "الجذع مشترك", levels: [{ id: "tc", label: curriculumLevelLabel("tc") }], cycle: "common" },
    { label: "البكالوريا", levels: ["b1", "b2"].map((id) => ({ id, label: curriculumLevelLabel(id) })), cycle: "bac" },
  ];
}

export function curriculumLevelLabel(levelId: string): string {
  const found = schoolLevelGroups.flatMap((g) => g.levels).find((l) => l.id === levelId);
  return found?.label ?? levelId;
}

export function streamsForLevel(levelId: string): CurriculumStream[] {
  return [...curriculumStreams].filter((s) => s.appliesTo.includes(levelId));
}

export function defaultStream(levelId: string): CurriculumStream | null {
  return streamsForLevel(levelId)[0] ?? null;
}

export function hasStreams(levelId: string): boolean {
  return streamsForLevel(levelId).length > 0;
}

export function isBacLevel(levelId: string): boolean {
  return levelId.startsWith("b");
}

export function subjectsFor(levelId: string, streamId: string | null): CurriculumSubject[] {
  return [...curriculumSubjects]
    .filter((s) => s.levelIds.includes(levelId) && (s.streamId === null || s.streamId === streamId))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function streamLabel(streamId: string | null): string {
  if (!streamId) return "غير محددة";
  return curriculumStreams.find((s) => s.id === streamId)?.label ?? streamId;
}

/* ------------------------------------------------------------------ */
/* SAMPLE_LEVELS — level choices for the admin Content tab              */
/* ------------------------------------------------------------------ */

export interface SampleSubject {
  id: string;
  nameAr: string;
}

export interface SampleLevel {
  id: string;
  nameAr: string;
  subjects: SampleSubject[];
}

/** Sample levels with the subjects available for each level (derived from curriculumSubjects). */
export const SAMPLE_LEVELS: SampleLevel[] = schoolLevelGroups.flatMap((group) =>
  group.levels.map((level) => ({
    id: level.id,
    nameAr: level.label,
    subjects: curriculumSubjects
      .filter((s) => s.levelIds.includes(level.id))
      .map((s) => ({ id: s.id, nameAr: s.name })),
  })),
);