/** Grade calculation rules (Moroccan scale: marks out of 20, weighted by coefficient). */

export interface Subject {
  id: string;
  name: string;
  /** Raw text typed by the student. */
  coefficient: string;
  /** Raw text of each test grade; empty means "not entered yet". */
  grades: string[];
}

export const MAX_GRADE = 20;

function toNumber(raw: string): number | null {
  const text = raw.trim().replace(",", ".");
  if (text === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

/** A valid grade is a number from 0 to 20; anything else is ignored. */
export function parseGrade(raw: string): number | null {
  const value = toNumber(raw);
  return value === null || value < 0 || value > MAX_GRADE ? null : value;
}

/** A valid coefficient is a number greater than 0. */
export function parseCoefficient(raw: string): number | null {
  const value = toNumber(raw);
  return value === null || value <= 0 ? null : value;
}

/** Mean of the valid test grades of one subject, or null when none is entered. */
export function subjectAverage(grades: string[]): number | null {
  const valid = grades.map(parseGrade).filter((g): g is number => g !== null);
  if (valid.length === 0) return null;
  return valid.reduce((sum, g) => sum + g, 0) / valid.length;
}

/** Sum(subject average x coefficient) / Sum(coefficients), over subjects that have both. */
export function overallAverage(subjects: Subject[]): number | null {
  let total = 0;
  let weights = 0;
  for (const subject of subjects) {
    const average = subjectAverage(subject.grades);
    const coefficient = parseCoefficient(subject.coefficient);
    if (average === null || coefficient === null) continue;
    total += average * coefficient;
    weights += coefficient;
  }
  return weights === 0 ? null : total / weights;
}

export function mentionFor(average: number): string {
  if (average >= 16) return "حسن جداً";
  if (average >= 14) return "حسن";
  if (average >= 12) return "مستحسن";
  if (average >= 10) return "مقبول";
  return "دون المعدل";
}
