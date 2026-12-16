import { describe, expect, it } from 'vitest';
import {
  DRILL_MODULES,
  ALL_MODULE_IDS,
  generateNextProblem,
} from '../modules';
import { gradeAnswer } from '../grader';
import {
  createSeededRng,
  formatRadicalPlain,
  gcd,
  isSquareFree,
  radicalToNumber,
} from '../mathUtils';
import type { ExpectedAnswer, RadicalValue } from '../types';

function assertValidRadical(v: RadicalValue) {
  expect(Number.isInteger(v.num)).toBe(true);
  expect(Number.isInteger(v.rad)).toBe(true);
  expect(Number.isInteger(v.den)).toBe(true);
  expect(Number.isFinite(radicalToNumber(v))).toBe(true);
  expect(v.den).toBeGreaterThan(0);
  expect(v.rad).toBeGreaterThanOrEqual(1);
  expect(isSquareFree(v.rad)).toBe(true);
  if (v.num !== 0) {
    expect(gcd(Math.abs(v.num), v.den)).toBe(1);
  }
}

function buildCanonicalInputs(expected: ExpectedAnswer): string[] {
  switch (expected.kind) {
    case 'radical':
      return [formatRadicalPlain(expected.value)];
    case 'two-roots':
      return [
        formatRadicalPlain(expected.values[0]),
        formatRadicalPlain(expected.values[1]),
      ];
    case 'pair':
    case 'range':
      return [
        formatRadicalPlain(expected.values[0]),
        formatRadicalPlain(expected.values[1]),
      ];
    case 'ratio':
      return [String(expected.values[0]), String(expected.values[1])];
    case 'expression':
      return [expected.canonical];
  }
}

describe('All 6 drill modules & pattern generators (150 runs each)', () => {
  it('registers all 6 Phase 0 modules', () => {
    expect(DRILL_MODULES).toHaveLength(6);
    expect(ALL_MODULE_IDS).toEqual([
      'sqrt-rationalize',
      'expand-factor',
      'quadratic-eq',
      'functions-quick',
      'linear-speed',
      'geometry-ratio',
    ]);
  });

  for (const mod of DRILL_MODULES) {
    describe(`module: ${mod.id}`, () => {
      for (const pat of mod.patterns) {
        it(`pattern "${pat.id}" generates 150 valid, self-consistent problems`, () => {
          const rng = createSeededRng(
            Array.from(`${mod.id}:${pat.id}`).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17),
          );

          for (let i = 0; i < 150; i += 1) {
            const p = pat.generate(rng);

            expect(p.moduleId).toBe(mod.id);
            expect(p.patternId).toBe(pat.id);
            expect(p.signature.length).toBeGreaterThan(0);
            expect(p.prompt.length).toBeGreaterThan(0);
            expect(p.answerDisplay.length).toBeGreaterThan(0);
            expect(p.technique.length).toBeGreaterThan(0);
            expect(p.difficulty).toBeGreaterThanOrEqual(1);
            expect(p.difficulty).toBeLessThanOrEqual(5);

            // Guard against NaN / Infinity / undefined leaks
            for (const text of [p.signature, p.prompt, p.answerDisplay, p.technique]) {
              expect(text).not.toMatch(/NaN|Infinity|undefined|null/);
            }

            // Validate structured expected value
            switch (p.expected.kind) {
              case 'radical':
                assertValidRadical(p.expected.value);
                break;
              case 'two-roots':
                assertValidRadical(p.expected.values[0]);
                assertValidRadical(p.expected.values[1]);
                break;
              case 'pair':
                assertValidRadical(p.expected.values[0]);
                assertValidRadical(p.expected.values[1]);
                break;
              case 'range':
                assertValidRadical(p.expected.values[0]);
                assertValidRadical(p.expected.values[1]);
                expect(radicalToNumber(p.expected.values[0])).toBeLessThanOrEqual(
                  radicalToNumber(p.expected.values[1]),
                );
                break;
              case 'ratio':
                expect(p.expected.values[0]).toBeGreaterThan(0);
                expect(p.expected.values[1]).toBeGreaterThan(0);
                expect(gcd(p.expected.values[0], p.expected.values[1])).toBe(1);
                break;
              case 'expression':
                expect(p.expected.canonical.length).toBeGreaterThan(0);
                break;
            }

            // Self-consistency: canonical answer must always grade as 'correct'
            const canonicalInputs = buildCanonicalInputs(p.expected);
            const result = gradeAnswer(p.expected, canonicalInputs);
            expect(result.status).toBe('correct');

            // Two-roots must also accept swapped order
            if (p.expected.kind === 'two-roots') {
              const swapped = gradeAnswer(p.expected, [canonicalInputs[1]!, canonicalInputs[0]!]);
              expect(swapped.status).toBe('correct');
            }
          }
        });
      }
    });
  }

  it('avoids consecutive duplicate signatures across 50 generated questions', () => {
    const rng = createSeededRng(20261216);
    const recent: string[] = [];
    for (let i = 0; i < 50; i += 1) {
      const next = generateNextProblem({
        moduleIds: ['sqrt-rationalize'],
        recentSignatures: recent,
        rng,
      });
      if (recent.length > 0) {
        expect(next.signature).not.toBe(recent[recent.length - 1]);
      }
      recent.push(next.signature);
    }
  });
});
