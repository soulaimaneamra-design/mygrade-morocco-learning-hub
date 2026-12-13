/** Grade calculation rules (Moroccan scale: marks out of 20, weighted by coefficient). */

/** Moroccan national exam coefficients per cycle */
export const BACCALAUREATE_NATIONAL_COEFF = 0.50;
export const BACCALAUREATE_REGIONAL_COEFF = 0.25;
export const BACCALAUREATE_CONTINUOUS_COEFF = 0.25;

export const TROISIEME_EDNADI_COEFF_CONTINUOUS = 0.30;
export const TROISIEME_EDNADI_COEFF_LOCAL = 0.30;
export const TROISIEME_EDNADI_COEFF_REGIONAL = 0.40;

export const SIXIEME_PRIMAIRE_COEFF_CONTINUOUS = 0.50;
export const SIXIEME_PRIMAIRE_COEFF_REGIONAL = 0.50;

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
export function bacOverallGrade(nationalExam: number, regionalExam: number, continuous: number): number {
  return Number(((nationalExam * BACCALAUREATE_NATIONAL_COEFF) + (regionalExam * BACCALAUREATE_REGIONAL_COEFF) + (continuous * BACCALAUREATE_CONTINUOUS_COEFF)).toFixed(2));
}

/** Troisième ENADDI: (continuous × 0.30) + (local exam × 0.30) + (regional × 0.40) */
export function troisiemeENADDiGrade(continuous: number, localExam: number, regionalExam: number): number {
  return Number(((continuous * TROISIEME_EDNADI_COEFF_CONTINUOUS) + (localExam * TROISIEME_EDNADI_COEFF_LOCAL) + (regionalExam * TROISIEME_EDNADI_COEFF_REGIONAL)).toFixed(2));
}

/** Sixième Primaire: (continuous × 0.50) + (regional exam × 0.50) */
export function sixiemePrimaireGrade(continuous: number, regionalExam: number): number {
  return Number(((continuous * SIXIEME_PRIMAIRE_COEFF_CONTINUOUS) + (regionalExam * SIXIEME_PRIMAIRE_COEFF_REGIONAL)).toFixed(2));
}

/** What do I need to pass? Calculate exact grade needed. */
export interface NeedToPassResult {
  target: "pass" | "mention";
  needed: number; // grade needed (0-20), or null if impossible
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
  totalCount: number,
  targetAverage: number,
  remainingWeight: number,
  currentWeightedSum: number = 0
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
export function qualifiesForMention(average: number, mention: "مستحسن" | "حسن" | "حسن جداً"): boolean {
  if (mention === "حسن جداً") return average >= 16;
  if (mention === "حسن") return average >= 14;
  if (mention === "مستحسن") return average >= 12;
  return false;
}
