/** Grade calculation rules (Moroccan scale: marks out of 20, weighted by coefficient). */

/** Moroccan national exam coefficients per cycle */
export const BACCALAUREATE_NATIONAL_COEFF = 0.5;
export const BACCALAUREATE_REGIONAL_COEFF = 0.25;
export const BACCALAUREATE_CONTINUOUS_COEFF = 0.25;

export const TROISIEME_EDNADI_COEFF_CONTINUOUS = 0.3;
export const TROISIEME_EDNADI_COEFF_LOCAL = 0.3;
export const TROISIEME_EDNADI_COEFF_REGIONAL = 0.4;

export const SIXIEME_PRIMAIRE_COEFF_CONTINUOUS = 0.5;
export const SIXIEME_PRIMAIRE_COEFF_REGIONAL = 0.5;

/** Continuous assessment mean (average of all entered test grades across all subjects). */
export function continuousAssessmentAverage(subjects: Subject[]): number | null {
  const averages: number[] = [];
  for (const subject of subjects) {
    const avg = subjectAverage(subject.grades);
    if (avg !== null) averages.push(avg);
  }
  if (averages.length === 0) return null;
  return averages.reduce((sum, a) => sum + a, 0) / averages.length;
}

/** Bacculoreaate overall: (national × 0.50) + (regional × 0.25) + (continuous × 0.25) */
export function bacOverallGrade(
  nationalExam: number,
  regionalExam: number,
  continuous: number,
): number {
  return Number(
    (
      nationalExam * BACCALAUREATE_NATIONAL_COEFF +
      regionalExam * BACCALAUREATE_REGIONAL_COEFF +
      continuous * BACCALAUREATE_CONTINUOUS_COEFF
    ).toFixed(2),
  );
}

/** Troisième ENADDI: (continuous × 0.30) + (local exam × 0.30) + (regional × 0.40) */
export function troisiemeENADDiGrade(
  continuous: number,
  localExam: number,
  regionalExam: number,
): number {
  return Number(
    (
      continuous * TROISIEME_EDNADI_COEFF_CONTINUOUS +
      localExam * TROISIEME_EDNADI_COEFF_LOCAL +
      regionalExam * TROISIEME_EDNADI_COEFF_REGIONAL
    ).toFixed(2),
  );
}

/** Sixième Primaire: (continuous × 0.50) + (regional exam × 0.50) */
export function sixiemePrimaireGrade(continuous: number, regionalExam: number): number {
  return Number(
    (
      continuous * SIXIEME_PRIMAIRE_COEFF_CONTINUOUS +
      regionalExam * SIXIEME_PRIMAIRE_COEFF_REGIONAL
    ).toFixed(2),
  );
}

/** What do I need to pass? Calculate exact grade needed. */
export interface NeedToPassResult {
  target: "pass" | "mention";
  needed: number | null; // grade needed (0-20), or null if impossible
  message: string;
}

/**
 * Calculate the exact grade needed in remaining exams to reach a target.
 *
 * @param currentAverage Current weighted average (or null if no grades entered)
 * @param currentCount Number of subjects contributing to current average
 * @param totalCount Total number of subjects
 * @param targetAverage Target average to reach (e.g., 10 for pass, 12 for مستحسن)
 * @param remainingWeight Total weight of remaining exams (0-1)
 * @param currentWeightedSum Sum of (average × coefficient) for already-entered subjects
 */
export function calculateNeededGrade(
  currentAverage: number | null,
  currentCount: number,
  _totalCount: number,
  targetAverage: number,
  remainingWeight: number,
  currentWeightedSum: number = 0,
): NeedToPassResult {
  if (currentAverage === null || currentCount === 0) {
    // No grades entered yet - need to compute from scratch
    // To reach targetAverage with totalWeight = 1:
    // needed = (targetAverage * 1 - 0) / remainingWeight
    // But we need to ensure it's within 0-20 range
    const needed = Number(((targetAverage - 0) / remainingWeight).toFixed(2));
    const feasible = needed >= 0 && needed <= 20;
    return {
      target: "pass",
      needed: feasible ? needed : null,
      message: feasible
        ? `تحتاج إلى متوسط ${needed.toFixed(2)} في جميع المواد للوصول إلى ${targetAverage}/20`
        : "المعدل المستهدف غير achievable مع الحدود القصوى 20/20",
    };
  }

  // We have some grades entered. Calculate what's needed from remaining.
  // Current weighted contribution + remaining weighted contribution = target * total weight
  // currentWeightedSum + needed * remainingWeight = targetAverage * (currentWeight + remainingWeight)
  // remainingWeight is the proportion of remaining exams out of total weight

  // Simplified: assume remaining exams have total coefficient weight = remainingWeight
  // needed = (targetAverage * totalWeight - currentWeightedSum) / remainingWeight
  // Since we normalize, totalWeight = 1 in our system

  const needed = Number(((targetAverage * 1 - currentWeightedSum) / remainingWeight).toFixed(2));
  const feasible = needed >= 0 && needed <= 20;

  return {
    target: "pass",
    needed: feasible ? needed : null,
    message: feasible
      ? `تحتاج إلى ${needed.toFixed(2)} في الامتحانات المتبقية للوصول إلى ${targetAverage}/20`
      : "المعدل المطلوب غير ممكن مع الحدود القصوى 20/20",
  };
}

/** Mention levels (Moroccan system) */
export function mentionFor(average: number): string {
  if (average >= 16) return "حسن جداً";
  if (average >= 14) return "حسن";
  if (average >= 12) return "مستحسن";
  if (average >= 10) return "مقبول";
  return "دون المعدل";
}

/** Check if average qualifies for a Moroccan mention */
export function qualifiesForMention(
  average: number,
  mention: "مستحسن" | "حسن" | "حسن جداً",
): boolean {
  if (mention === "حسن جداً") return average >= 16;
  if (mention === "حسن") return average >= 14;
  if (mention === "مستحسن") return average >= 12;
  return false;
}

/** Parse a grade string (with comma or dot decimal) to a number. */
export function parseGrade(grade: string): number | null {
  // digit, dot or comma only (written with char-class escapes, not \d)
  const cleaned = grade.replace(/[^0-9.,]/g, "").replace(",", ".");
  // a leading minus means a negative mark, never a valid grade
  if (grade.trim().startsWith("-")) return null;
  const value = parseFloat(cleaned);
  return value >= 0 && value <= 20 && !isNaN(value) ? value : null;
}

/** Parse a coefficient string to a number. */
export function parseCoefficient(coeff: string): number | null {
  const value = parseFloat(coeff.replace(/[^0-9.]/g, ""));
  return value > 0 && !isNaN(value) ? value : null;
}

/** Calculate the average of a subject's grades, ignoring empty ones. */
export function subjectAverage(grades: string[]): number | null {
  const validGrades = grades.map((g) => parseGrade(g)).filter((g) => g !== null);
  if (validGrades.length === 0) return null;
  const sum = validGrades.reduce((a, b) => a + b, 0);
  return sum / validGrades.length;
}

/** Calculate the weighted overall average of subjects by their coefficients. */
export function overallAverage(subjects: Subject[]): number | null {
  const validSubjects = subjects.filter(
    (s) => parseCoefficient(s.coefficient) !== null && subjectAverage(s.grades) !== null,
  );
  if (validSubjects.length === 0) return null;

  const weightedSum = validSubjects.reduce((acc, subject) => {
    const coeff = parseCoefficient(subject.coefficient)!;
    const avg = subjectAverage(subject.grades)!;
    return acc + coeff * avg;
  }, 0);

  const totalCoeff = validSubjects.reduce(
    (acc, subject) => acc + parseCoefficient(subject.coefficient)!,
    0,
  );

  return totalCoeff > 0 ? weightedSum / totalCoeff : null;
}

/** Subject type for grade calculations. */
export interface Subject {
  id: string;
  name: string;
  coefficient: string;
  grades: string[];
}
/** Moroccan grading weights by level and cycle. */
export type MoroccanGradingWeights = {
  continuous: number;
  local: number;
  regional: number;
  national: number;
};

/** Cycle of a level id ("primary" | "middle" | "common" | "bac"). */
function curriculumCycleOf(levelId: string): "primary" | "middle" | "common" | "bac" {
  if (levelId.startsWith("p")) return "primary";
  if (levelId.startsWith("c")) return "middle";
  if (levelId === "tc") return "common";
  return "bac";
}

/** Get grading weights for a specific level and cycle. */
export function getMoroccanGradingWeights(
  levelId: string,
  streamId: string | null,
): MoroccanGradingWeights {
  const cycle = curriculumCycleOf(levelId);

  // Primary cycle: 50% continuous + 50% regional exam
  if (cycle === "primary") {
    return { continuous: 0.5, local: 0, regional: 0.5, national: 0 };
  }

  // Middle school (3ème ENADDI): 40% CC + 30% local + 30% regional
  if (cycle === "middle") {
    return { continuous: 0.4, local: 0.3, regional: 0.3, national: 0 };
  }

  // Common core (joussem): same as middle for now
  if (levelId === "tc") {
    return { continuous: 0.4, local: 0.3, regional: 0.3, national: 0 };
  }

  // Bac levels
  if (cycle === "bac") {
    if (levelId === "b2") {
      // Second year Bac: 25% CC + 25% Régional + 50% National
      return { continuous: 0.25, local: 0.25, regional: 0.25, national: 0.5 };
    } else {
      // First year Bac: 40% CC + 30% Local + 30% Régional (similar to 3ème)
      // But with national exam having some weight too
      return { continuous: 0.4, local: 0.2, regional: 0.3, national: 0.1 };
    }
  }

  // Default fallback
  return { continuous: 0.5, local: 0, regional: 0.5, national: 0 };
}

/**
 * Calculate the final grade for a Moroccan student based on their level and stream.
 *
 * @param subjects The subject list with entered grades
 * @param levelId The student's level ID
 * @param streamId The student's stream ID (null if no stream)
 * @param continuousGrades Optional pre-computed continuous assessment mean (out of 20)
 * @param localExamGrade Optional local exam grade (out of 20, if already entered)
 * @param regionalExamGrade Optional regional exam grade (out of 20, if already entered)
 * @param nationalExamGrade Optional national exam grade (out of 20, if already entered, Bac only)
 * @returns Object with cycle-specific grades and mention
 */
export interface MoroccalFinalResult {
  continuousMean: number | null; // CC mean out of 20
  localExam: number | null; // Local exam grade out of 20 (if applicable)
  regionalExam: number | null; // Regional exam grade out of 20
  nationalExam: number | null; // National exam grade out of 20 (Bac only)
  finalGrade: number | null; // Final weighted grade out of 20
  mention: string | null; // Mention (حسن جداً، حسن، مستحسن، مقبول، دون المعدل)
  weights: MoroccanGradingWeights; // The weights used for calculation
}

/** Calculate the final Moroccan grade based on level, stream, and entered grades. */
export function calculateMoroccanFinalGrade(
  subjects: Subject[],
  levelId: string,
  streamId: string | null,
  continuousGrades: number | null = null,
  localExamGrade: number | null = null,
  regionalExamGrade: number | null = null,
  nationalExamGrade: number | null = null,
): MoroccalFinalResult {
  const weights = getMoroccanGradingWeights(levelId, streamId);

  // Calculate continuous assessment mean from subjects if not provided
  const continuousMean: number | null =
    continuousGrades !== null ? continuousGrades : continuousAssessmentAverage(subjects);

  // Use provided grades or null
  const local = localExamGrade;
  const regional = regionalExamGrade;
  const national = nationalExamGrade;

  // Calculate final grade based on weights
  let finalGrade: number | null = null;

  // Apply the appropriate formula based on weights
  const continuousValue = continuousMean !== null ? continuousMean : 0;
  const localValue = local !== null ? local : 0;
  const regionalValue = regional !== null ? regional : 0;
  const nationalValue = national !== null ? national : 0;

  // Calculate using the weights
  const weightedSum =
    continuousValue * weights.continuous +
    localValue * weights.local +
    regionalValue * weights.regional +
    nationalValue * weights.national;

  finalGrade = Number(weightedSum.toFixed(2));

  // Determine mention based on final grade
  let mention: string | null = null;
  if (finalGrade !== null) {
    if (finalGrade >= 16) mention = "حسن جداً";
    else if (finalGrade >= 14) mention = "حسن";
    else if (finalGrade >= 12) mention = "مستحسن";
    else if (finalGrade >= 10) mention = "مقبول";
    else mention = "دون المعدل";
  }

  return {
    continuousMean,
    localExam: local,
    regionalExam: regional,
    nationalExam: national,
    finalGrade,
    mention,
    weights,
  };
}
