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

describe('All 8 drill modules & pattern generators (200 runs each)', () => {
  it('registers all 8 Phase 0 modules and 31 patterns while keeping existing IDs', () => {
    expect(DRILL_MODULES).toHaveLength(8);
    expect(ALL_MODULE_IDS).toEqual([
      'sqrt-rationalize',
      'expand-factor',
      'quadratic-eq',
      'functions-quick',
      'linear-speed',
      'geometry-ratio',
      'solid-geometry',
      'probability-basic',
    ]);
    const totalPatterns = DRILL_MODULES.reduce((sum, m) => sum + m.patterns.length, 0);
    expect(totalPatterns).toBe(31);
  });

  for (const mod of DRILL_MODULES) {
    describe(`module: ${mod.id}`, () => {
      for (const pat of mod.patterns) {
        it(`pattern "${pat.id}" generates 200 valid, self-consistent problems`, () => {
          const rng = createSeededRng(
            Array.from(`${mod.id}:${pat.id}`).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17),
          );

          for (let i = 0; i < 200; i += 1) {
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

            // Domain-specific invariants for newly added modules
            if (mod.id === 'solid-geometry' && p.expected.kind === 'radical') {
              expect(radicalToNumber(p.expected.value)).toBeGreaterThan(0);
            }
            if (mod.id === 'probability-basic' && p.expected.kind === 'radical') {
              expect(p.expected.value.rad).toBe(1);
              expect(p.expected.value.num).toBeGreaterThan(0);
              expect(p.expected.value.num).toBeLessThan(p.expected.value.den);
              expect(gcd(p.expected.value.num, p.expected.value.den)).toBe(1);
              const prob = p.expected.value.num / p.expected.value.den;
              expect(prob).toBeGreaterThan(0);
              expect(prob).toBeLessThan(1);
              // Unreduced equivalent (2x/2y) must be flagged as needs_simplification
              const unreduced = `${p.expected.value.num * 2}/${p.expected.value.den * 2}`;
              expect(gradeAnswer(p.expected, [unreduced]).status).toBe('needs_simplification');
            }
          }
        });
      }
    });
  }

  it('covers new variants and hint/technique rules for the 3 weak patterns', () => {
    const quadMod = DRILL_MODULES.find((m) => m.id === 'quadratic-eq')!;
    const funcMod = DRILL_MODULES.find((m) => m.id === 'functions-quick')!;
    const factorPat = quadMod.patterns.find((p) => p.id === 'factor-roots')!;
    const sqrtPat = quadMod.patterns.find((p) => p.id === 'sqrt-roots')!;
    const rangePat = funcMod.patterns.find((p) => p.id === 'quad-range')!;

    const rng = createSeededRng(20261218);
    const factorSigs = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      const p = factorPat.generate(rng);
      if (p.signature.includes(':zero:')) factorSigs.add('zero');
      else if (p.signature.includes(':move:')) factorSigs.add('move');
      else factorSigs.add('standard');
      expect(p.technique).toContain('符号を反転');
      expect(p.technique).toContain('検算');
      if (p.expected.kind === 'two-roots') {
        expect(radicalToNumber(p.expected.values[0])).not.toBe(radicalToNumber(p.expected.values[1]));
      }
    }
    expect(factorSigs).toEqual(new Set(['standard', 'zero', 'move']));

    const sqrtKinds = new Set<string>();
    for (let i = 0; i < 250; i += 1) {
      const p = sqrtPat.generate(rng);
      const kind = p.signature.split(':')[1] ?? '';
      sqrtKinds.add(kind);
      expect(p.technique).toContain('±');
      if (p.expected.kind === 'two-roots') {
        const pos = p.expected.values[0];
        const neg = p.expected.values[1];
        expect(pos.num).toBe(-neg.num);
        expect(pos.rad).toBe(neg.rad);
        expect(pos.den).toBe(neg.den);
      }
    }
    expect(sqrtKinds.has('sqrt-perfect')).toBe(true);
    expect(sqrtKinds.has('sqrt-rad')).toBe(true);
    expect(sqrtKinds.has('sqrt-scaled')).toBe(true);
    expect(sqrtKinds.has('sqrt-ss-p')).toBe(true);
    expect(sqrtKinds.has('sqrt-ss-r')).toBe(true);
    expect(sqrtKinds.has('sqrt-frac')).toBe(true);

    let sawHalf = false;
    let sawNeg = false;
    let sawCrossZero = false;
    let sawNoCross = false;
    const hints = new Set<string>();
    for (let i = 0; i < 250; i += 1) {
      const p = rangePat.generate(rng);
      hints.add(p.inputHint ?? '');
      const parts = p.signature.split(':');
      const coeffStr = parts[2] ?? '1';
      const loX = Number(parts[3]);
      const hiX = Number(parts[4]);
      const [cNum, cDen] = coeffStr.includes('/')
        ? coeffStr.split('/').map(Number)
        : [Number(coeffStr), 1];
      if (cDen === 2) sawHalf = true;
      if ((cNum ?? 1) < 0) sawNeg = true;
      const crosses = loX <= 0 && 0 <= hiX;
      if (crosses) sawCrossZero = true;
      else sawNoCross = true;
      const a = (cNum ?? 1) / (cDen ?? 1);
      const vals = [a * loX * loX, a * hiX * hiX];
      if (crosses) vals.push(0);
      if (p.expected.kind === 'range') {
        expect(radicalToNumber(p.expected.values[0])).toBeCloseTo(Math.min(...vals), 10);
        expect(radicalToNumber(p.expected.values[1])).toBeCloseTo(Math.max(...vals), 10);
      }
    }
    expect(sawHalf).toBe(true);
    expect(sawNeg).toBe(true);
    expect(sawCrossZero).toBe(true);
    expect(sawNoCross).toBe(true);
    expect(hints.size).toBe(1);
  });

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
