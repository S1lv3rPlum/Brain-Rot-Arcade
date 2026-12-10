import { describe, it, expect } from 'vitest';
import { QUESTIONS } from '../src/games/quiz-party/questions.js';

describe('Quiz Party questions', () => {
  it('has lots of questions, each with 4 different choices and a real answer', () => {
    expect(QUESTIONS.length).toBeGreaterThan(150);
    const seen = new Set();
    for (const q of QUESTIONS) {
      expect(q.choices, q.q).toHaveLength(4);
      expect(new Set(q.choices).size, q.q).toBe(4);
      expect(q.choices[q.answer], q.q).toBeTruthy();
      expect(seen.has(q.q), q.q).toBe(false);
      seen.add(q.q);
    }
  });
  it('the right answer is spread around, not always in the same spot', () => {
    const counts = [0, 0, 0, 0];
    for (const q of QUESTIONS) counts[q.answer] += 1;
    for (const c of counts) expect(c).toBeGreaterThan(QUESTIONS.length * 0.12);
  });
});
