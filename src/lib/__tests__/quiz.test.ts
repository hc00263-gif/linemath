import { describe, expect, it } from "vitest";
import { buildQuiz, quizRating, QUIZ_LENGTH } from "../quiz";

describe("buildQuiz", () => {
  it("is reproducible from its seed", () => {
    expect(buildQuiz(42)).toEqual(buildQuiz(42));
    expect(buildQuiz(42)).not.toEqual(buildQuiz(43));
  });
  it("always builds well-formed questions", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const quiz = buildQuiz(seed);
      expect(quiz).toHaveLength(QUIZ_LENGTH);
      for (const q of quiz) {
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.options[q.answer]).toBeDefined();
        expect(q.learnHref.startsWith("/")).toBe(true);
      }
    }
  });
  it("computes the right answers", () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const q of buildQuiz(seed)) {
        const correct = q.options[q.answer];
        if (q.prompt.startsWith("At standard -110")) expect(correct).toBe("52.4%");
        if (q.prompt === "What win probability do -150 odds imply?") expect(correct).toBe("60.0%");
        if (q.prompt === "What is decimal 2.50 in American odds?") expect(correct).toBe("+150");
        if (q.prompt === "What is decimal 1.50 in American odds?") expect(correct).toBe("-200");
        if (q.prompt.includes("2-leg parlay of -110")) expect(correct).toBe("+264");
        if (q.prompt.includes("3-leg parlay of -110")) expect(correct).toBe("+596");
        if (q.prompt === "You bet $50.00 at +150 and win. What is your profit?") expect(correct).toBe("$75.00");
      }
    }
  });
});

describe("quizRating", () => {
  it("rates scores", () => {
    expect(quizRating(10)).toBe("Sharp");
    expect(quizRating(0)).toBe("Just here for the parlays");
  });
});
