import { describe, expect, it } from "vitest";
import { overallAverage, parseGrade, subjectAverage, type Subject } from "@/lib/grades";

const subject = (coefficient: string, grades: string[]): Subject => ({
  id: coefficient + grades.join(),
  name: "مادة",
  coefficient,
  grades,
});

describe("grade calculator", () => {
  it("accepts grades from 0 to 20 only, with comma or dot decimals", () => {
    expect(parseGrade("15,5")).toBe(15.5);
    expect(parseGrade("20")).toBe(20);
    expect(parseGrade("21")).toBeNull();
    expect(parseGrade("-1")).toBeNull();
    expect(parseGrade("")).toBeNull();
  });

  it("averages a subject over its entered tests, ignoring empty ones", () => {
    expect(subjectAverage(["12", "", "16"])).toBe(14);
    expect(subjectAverage(["", ""])).toBeNull();
  });

  it("weights subject averages by their coefficients", () => {
    // (14 x 5 + 10 x 2) / 7 = 12.857...
    const result = overallAverage([subject("5", ["12", "16"]), subject("2", ["10"])]);
    expect(result).toBeCloseTo(90 / 7, 10);
  });

  it("leaves out subjects without grades or without a valid coefficient", () => {
    const result = overallAverage([
      subject("5", ["18"]),
      subject("3", []),
      subject("0", ["2"]),
    ]);
    expect(result).toBe(18);
    expect(overallAverage([subject("3", [])])).toBeNull();
  });
});
