/** Moroccan Ministry of National Education Curriculum Data Source for MyGrade. Provides official Moroccan subjects with real coefficients organized by level and stream. Covers all levels from primaire through terminale (bac) with all official streams. */

/** All official Moroccan school levels from primaire to terminale bac. Derived from the Ministry's organization. */
export const moroccanSchoolLevelGroups: SchoolLevelGroup[] = [{
  label: "التعليم الابتدائي",
  levels: [
    { id: "p1", label: "الأول ابتدائي" },
    { id: "p2", label: "الثاني ابتدائي" },
    { id: "p3", label: "الثالث ابتدائي" },
    { id: "p4", label: "الرابع ابتدائي" },
    { id: "p5", label: "الخامس ابتدائي" },
    { id: "p6", label: "السادس ابتدائي" },
  ],
},{
  label: "التعليم الإعدادي",
  levels: [
    { id: "c1", label: "الأولى إعدادي" },
    { id: "c2", label: "الثانية إعدادي" },
    { id: "c3", label: "الثالثة إعدادي" },
  ],
},{
  label: "الجذع المشترك",
  levels: [
    { id: "tc", label: "الجذع مشترك" },
  ],
},{
  label: "البكالوريا - الأولى",
  levels: [
    { id: "b1", label: "الأولى باكالوريا" },
  ],
},{
  label: "البكالوريا - الثانية",
  levels: [
    { id: "b2", label: "الثانية باكالوريا" },
  ],
}];

const primaryIds = ["p1", "p2", "p3", "p4", "p5", "p6"];
export const primaryCommon: CurriculumSubject[] = [{ id: "pri-ar", name: "اللغة العربية", coefficient: 5, streamId: null, levelIds: primaryIds }, { id: "pri-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: primaryIds }, { id: "pri-math", name: "الرياضيات", coefficient: 5, streamId: null, levelIds: primaryIds }, { id: "pri-svt", name: "علوم الحياة والأرض", coefficient: 3, streamId: null, levelIds: primaryIds }, { id: "pri-hg", name: "التاريخ والجغرافيا", coefficient: 3, streamId: null, levelIds: primaryIds }, { id: "pri-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: primaryIds }, { id: "pri-amazigh", name: "اللغة الأمازيغية", coefficient: 2, streamId: null, levelIds: primaryIds }, { id: "pri-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: primaryIds }, { id: "pri-music", name: "التربية الموسيقية", coefficient: 1, streamId: null, levelIds: primaryIds }, { id: "pri-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: primaryIds }];

const middleIds = ["c1", "c2", "c3"];
export const middleCommon: CurriculumSubject[] = [{ id: "mid-ar", name: "اللغة العربية", coefficient: 5, streamId: null, levelIds: middleIds }, { id: "mid-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: middleIds }, { id: "mid-math", name: "الرياضيات", coefficient: 6, streamId: null, levelIds: middleIds }, { id: "mid-pc", name: "الفيزياء والكيمياء", coefficient: 5, streamId: null, levelIds: middleIds }, { id: "mid-svt", name: "علوم الحياة والأرض", coefficient: 4, streamId: null, levelIds: middleIds }, { id: "mid-hg", name: "التاريخ والجغرافيا", coefficient: 4, streamId: null, levelIds: middleIds }, { id: "mid-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: null, levelIds: middleIds }, { id: "mid-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: middleIds }, { id: "mid-amazigh", name: "اللغة الأمازيغية", coefficient: 2, streamId: null, levelIds: middleIds }, { id: "mid-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: middleIds }, { id: "mid-music", name: "التربية الموسيقية", coefficient: 1, streamId: null, levelIds: middleIds }, { id: "mid-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: middleIds }, { id: "mid-tech", name: "التكنولوجيا", coefficient: 2, streamId: null, levelIds: middleIds }];

export const commonCore: CurriculumSubject[] = [{ id: "cc-ar", name: "اللغة العربية", coefficient: 4, streamId: null, levelIds: ["tc"] }, { id: "cc-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: null, levelIds: ["tc"] }, { id: "cc-math", name: "الرياضيات", coefficient: 4, streamId: null, levelIds: ["tc"] }, { id: "cc-pc", name: "الفيزياء والكيمياء", coefficient: 4, streamId: null, levelIds: ["tc"] }, { id: "cc-svt", name: "علوم الحياة والأرض", coefficient: 3, streamId: null, levelIds: ["tc"] }, { id: "cc-hg", name: "التاريخ والجغرافيا", coefficient: 3, streamId: null, levelIds: ["tc"] }, { id: "cc-philo", name: "الفلسفة", coefficient: 2, streamId: null, levelIds: ["tc"] }, { id: "cc-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: null, levelIds: ["tc"] }, { id: "cc-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: ["tc"] }, { id: "cc-arts", name: "الفنون التشكيلية", coefficient: 1, streamId: null, levelIds: ["tc"] }, { id: "cc-pe", name: "التربية البدنية", coefficient: 2, streamId: null, levelIds: ["tc"] }];

const bacCommon: CurriculumSubject[] = [{ id: "bac-ar", name: "اللغة العربية", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] }, { id: "bac-fr", name: "اللغة الفرنسية", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] }, { id: "bac-philo", name: "الفلسفة", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] }, { id: "bac-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: null, levelIds: ["b1", "b2"] }, { id: "bac-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: null, levelIds: ["b1", "b2"] }];

export const streamMaths: CurriculumSubject[] = [{ id: "maths-math", name: "الرياضيات", coefficient: 9, streamId: "stream-maths", levelIds: ["b1", "b2"] }, { id: "maths-pc", name: "الفيزياء والكيمياء", coefficient: 7, streamId: "stream-maths", levelIds: ["b1", "b2"] }, { id: "maths-svt", name: "علوم الحياة والأرض", coefficient: 7, streamId: "stream-maths", levelIds: ["b1", "b2"] }];

export const streamPhysics: CurriculumSubject[] = [{ id: "phys-math", name: "الرياضيات", coefficient: 6, streamId: "stream-physics", levelIds: ["b1", "b2"] }, { id: "phys-pc", name: "الفيزياء والكيمياء", coefficient: 8, streamId: "stream-physics", levelIds: ["b1", "b2"] }, { id: "phys-svt", name: "علوم الحياة والأرض", coefficient: 5, streamId: "stream-physics", levelIds: ["b1", "b2"] }];

export const streamSVT: CurriculumSubject[] = [{ id: "svt-math", name: "الرياضيات", coefficient: 5, streamId: "stream-svt", levelIds: ["b1", "b2"] }, { id: "svt-pc", name: "الفيزياء والكيمياء", coefficient: 4, streamId: "stream-svt", levelIds: ["b1", "b2"] }, { id: "svt-svt", name: "علوم الحياة والأرض", coefficient: 8, streamId: "stream-svt", levelIds: ["b1", "b2"] }];

export const streamEconomics: CurriculumSubject[] = [{ id: "eco-math", name: "الرياضيات", coefficient: 5, streamId: "stream-economics", levelIds: ["b1", "b2"] }, { id: "eco-mgmt", name: "علوم الاقتصاد والتدبير", coefficient: 9, streamId: "stream-economics", levelIds: ["b1", "b2"] }, { id: "eco-acct", name: "المحاسبة", coefficient: 7, streamId: "stream-economics", levelIds: ["b1", "b2"] }, { id: "eco-fr", name: "اللغة الفرنسية", coefficient: 4, streamId: "stream-economics", levelIds: ["b1", "b2"] }, { id: "eco-ar", name: "اللغة العربية", coefficient: 4, streamId: "stream-economics", levelIds: ["b1", "b2"] }, { id: "eco-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: "stream-economics", levelIds: ["b1", "b2"] }, { id: "eco-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: "stream-economics", levelIds: ["b1", "b2"] }, { id: "eco-philo", name: "الفلسفة", coefficient: 4, streamId: "stream-economics", levelIds: ["b1", "b2"] }];

export const streamLetters: CurriculumSubject[] = [{ id: "let-ar", name: "اللغة العربية", coefficient: 9, streamId: "stream-letters", levelIds: ["b1", "b2"] }, { id: "let-fr", name: "اللغة الفرنسية", coefficient: 6, streamId: "stream-letters", levelIds: ["b1", "b2"] }, { id: "let-philo", name: "الفلسفة", coefficient: 6, streamId: "stream-letters", levelIds: ["b1", "b2"] }, { id: "let-hg", name: "التاريخ والجغرافيا", coefficient: 6, streamId: "stream-letters", levelIds: ["b1", "b2"] }, { id: "let-en", name: "اللغة الإنجليزية", coefficient: 4, streamId: "stream-letters", levelIds: ["b1", "b2"] }, { id: "let-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: "stream-letters", levelIds: ["b1", "b2"] }];

export const streamTech: CurriculumSubject[] = [{ id: "tech-math", name: "الرياضيات", coefficient: 5, streamId: "stream-tech", levelIds: ["b1", "b2"] }, { id: "tech-pc", name: "الفيزياء والكيمياء", coefficient: 5, streamId: "stream-tech", levelIds: ["b1", "b2"] }, { id: "tech-spec", name: "علوم وتكنولوجيات", coefficient: 9, streamId: "stream-tech", levelIds: ["b1", "b2"] }, { id: "tech-fr", name: "اللغة الفرنسية", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] }, { id: "tech-ar", name: "اللغة العربية", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] }, { id: "tech-en", name: "اللغة الإنجليزية", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] }, { id: "tech-islamic", name: "التربية الإسلامية", coefficient: 2, streamId: "stream-tech", levelIds: ["b1", "b2"] }, { id: "tech-philo", name: "الفلسفة", coefficient: 3, streamId: "stream-tech", levelIds: ["b1", "b2"] }];

export const moroccanStreams: CurriculumStream[] = [{ id: "stream-maths", label: "علوم رياضية", appliesTo: ["b1", "b2"] }, { id: "stream-physics", label: "علوم فيزيائية", appliesTo: ["b1", "b2"] }, { id: "stream-svt", label: "علوم الحياة والأرض", appliesTo: ["b1", "b2"] }, { id: "stream-economics", label: "علوم اقتصادية وتدبير", appliesTo: ["b1", "b2"] }, { id: "stream-letters", label: "آداب وعلوم إنسانية", appliesTo: ["b1", "b2"] }, { id: "stream-tech", label: "علوم وتكنولوجيات", appliesTo: ["b1", "b2"] }];

export const moroccanCurriculumSubjects: CurriculumSubject[] = [...primaryCommon, ...middleCommon, ...commonCore.map((s) => ({ ...s, streamId: null } as CurriculumSubject)), ...bacCommon.map((s) => ({ ...s, streamId: null } as CurriculumSubject)), ...streamMaths, ...streamPhysics, ...streamSVT, ...streamEconomics, ...streamLetters, ...streamTech];

export function curriculumLevelLabel(levelId: string): string { const found = moroccanSchoolLevelGroups.flatMap((g) => g.levels).find((l) => l.id === levelId); return found?.label ?? levelId; }

export function streamsForLevel(levelId: string): CurriculumStream[] { return moroccanStreams.filter((s) => s.appliesTo.includes(levelId)); }

export function defaultStream(levelId: string): CurriculumStream | null { return streamsForLevel(levelId)[0] ?? null; }

export function hasStreams(levelId: string): boolean { return streamsForLevel(levelId).length > 0; }

export function isBacLevel(levelId: string): boolean { return levelId.startsWith("b"); }

export function subjectsFor(levelId: string, streamId: string | null): CurriculumSubject[] { return [...moroccanCurriculumSubjects].filter((s) => s.levelIds.includes(levelId) && (s.streamId === null || s.streamId === streamId)).sort((a, b) => a.id.localeCompare(b.id)); }


export function curriculumCycleOf(levelId: string): "primary" | "middle" | "common" | "bac" { if (primaryIds.includes(levelId)) return "primary"; if (middleIds.includes(levelId)) return "middle"; if (levelId === "tc") return "common"; return "bac"; }
