import { describe, expect, it } from 'vitest';
import {
  gradeAnswer,
  NEEDS_SIMPLIFICATION_MSG,
  normalizeRawInput,
} from '../grader';
import { fracVal, intVal, makeRadical } from '../mathUtils';

describe('normalizeRawInput', () => {
  it('converts full-width characters, minus variants, superscripts, and strips spaces', () => {
    expect(normalizeRawInput(' －２， ３ ')).toBe('-2,3');
    expect(normalizeRawInput('（ｘ＋３）²')).toBe('(x+3)^2');
    expect(normalizeRawInput(' ６√２ ／ ３ ')).toBe('6√2/3');
  });
});

describe('gradeAnswer - radical & numeric simplification', () => {
  it('accepts simplified integers, fractions, and radicals', () => {
    expect(gradeAnswer({ kind: 'radical', value: intVal(-5) }, ['-5']).status).toBe('correct');
    expect(gradeAnswer({ kind: 'radical', value: intVal(-5) }, [' −５ ']).status).toBe('correct');
    expect(gradeAnswer({ kind: 'radical', value: fracVal(3, 2) }, ['3/2']).status).toBe('correct');
    expect(gradeAnswer({ kind: 'radical', value: makeRadical(6, 2, 1) }, ['6√2']).status).toBe('correct');
    expect(gradeAnswer({ kind: 'radical', value: makeRadical(3, 2, 2) }, ['3√2/2']).status).toBe('correct');
  });

  it('flags unreduced fractions as needs_simplification', () => {
    const r1 = gradeAnswer({ kind: 'radical', value: intVal(2) }, ['4/2']);
    expect(r1.status).toBe('needs_simplification');
    expect(r1.message).toBe(NEEDS_SIMPLIFICATION_MSG);

    const r2 = gradeAnswer({ kind: 'radical', value: fracVal(3, 2) }, ['6/4']);
    expect(r2.status).toBe('needs_simplification');

    const r3 = gradeAnswer({ kind: 'radical', value: makeRadical(2, 2, 1) }, ['4√2/2']);
    expect(r3.status).toBe('needs_simplification');
  });

  it('flags unrationalized denominators as needs_simplification', () => {
    const r1 = gradeAnswer({ kind: 'radical', value: makeRadical(4, 3, 1) }, ['12/√3']);
    expect(r1.status).toBe('needs_simplification');
    expect(r1.message).toBe(NEEDS_SIMPLIFICATION_MSG);

    const r2 = gradeAnswer({ kind: 'radical', value: makeRadical(1, 2, 2) }, ['1/√2']);
    expect(r2.status).toBe('needs_simplification');
  });

  it('flags unsimplified radicals as needs_simplification', () => {
    const r1 = gradeAnswer({ kind: 'radical', value: makeRadical(2, 3, 1) }, ['√12']);
    expect(r1.status).toBe('needs_simplification');

    const r2 = gradeAnswer({ kind: 'radical', value: makeRadical(4, 2, 1) }, ['2√8']);
    expect(r2.status).toBe('needs_simplification');

    const r3 = gradeAnswer({ kind: 'radical', value: intVal(2) }, ['√4']);
    expect(r3.status).toBe('needs_simplification');
  });

  it('rejects wrong sign or wrong values as incorrect', () => {
    expect(gradeAnswer({ kind: 'radical', value: intVal(5) }, ['-5']).status).toBe('incorrect');
    expect(gradeAnswer({ kind: 'radical', value: makeRadical(6, 2, 1) }, ['6√3']).status).toBe('incorrect');
    expect(gradeAnswer({ kind: 'radical', value: intVal(3) }, ['3/0']).status).toBe('incorrect');
  });
});

describe('gradeAnswer - two-roots, pairs, ranges, and ratios', () => {
  it('grades two roots order-independently via comma or two slots', () => {
    const expected = { kind: 'two-roots' as const, values: [intVal(-2), intVal(3)] as [ReturnType<typeof intVal>, ReturnType<typeof intVal>] };
    expect(gradeAnswer(expected, ['-2, 3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['3, -2']).status).toBe('correct');
    expect(gradeAnswer(expected, ['3', '-2']).status).toBe('correct');
    expect(gradeAnswer(expected, ['－２、３']).status).toBe('correct');
    expect(gradeAnswer(expected, ['-2 3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['3　-2']).status).toBe('correct');
    expect(gradeAnswer(expected, ['x = -2, x = 3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['2, -3']).status).toBe('incorrect');
  });

  it('handles ± equivalence, +- shorthand, single-slot two-roots, and detects unsimplified ±√12', () => {
    const pos = makeRadical(2, 3, 1);
    const neg = makeRadical(-2, 3, 1);
    const expected = { kind: 'two-roots' as const, values: [pos, neg] as [typeof pos, typeof neg] };

    expect(gradeAnswer(expected, ['±2√3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['±2√3', '']).status).toBe('correct');
    expect(gradeAnswer(expected, ['+-2√3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['-+2√3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['∓2√3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['x = ±2√3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['2√3, -2√3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['-2√3, 2√3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['±√12']).status).toBe('needs_simplification');
    expect(gradeAnswer(expected, ['±√(12)']).status).toBe('needs_simplification');
    expect(gradeAnswer(expected, ['2√3']).status).toBe('incorrect');
  });

  it('accepts single root or repeated root for double roots', () => {
    const expected = { kind: 'two-roots' as const, values: [intVal(3), intVal(3)] as [ReturnType<typeof intVal>, ReturnType<typeof intVal>] };
    expect(gradeAnswer(expected, ['3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['3', '']).status).toBe('correct');
    expect(gradeAnswer(expected, ['3', '3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['3, 3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['x = 3']).status).toBe('correct');
    expect(gradeAnswer(expected, ['6/2']).status).toBe('needs_simplification');
    expect(gradeAnswer(expected, ['-3']).status).toBe('incorrect');
  });

  it('grades range and ordered pairs strictly in slot order and accepts inequality or full-width comma', () => {
    const rangeExp = { kind: 'range' as const, values: [intVal(0), intVal(18)] as [ReturnType<typeof intVal>, ReturnType<typeof intVal>] };
    expect(gradeAnswer(rangeExp, ['0', '18']).status).toBe('correct');
    expect(gradeAnswer(rangeExp, ['0≦y≦18']).status).toBe('correct');
    expect(gradeAnswer(rangeExp, ['0 <= y <= 18']).status).toBe('correct');
    expect(gradeAnswer(rangeExp, ['０≤ｙ≤１８']).status).toBe('correct');
    expect(gradeAnswer(rangeExp, ['０，１８']).status).toBe('correct');
    expect(gradeAnswer(rangeExp, ['18', '0']).status).toBe('incorrect');
    expect(gradeAnswer(rangeExp, ['18≦y≦0']).status).toBe('incorrect');
    expect(gradeAnswer(rangeExp, ['0, 18, 20']).status).toBe('incorrect');
    expect(gradeAnswer(rangeExp, ['2', '18']).status).toBe('incorrect');

    const pairExp = { kind: 'pair' as const, values: [intVal(2), intVal(-5)] as [ReturnType<typeof intVal>, ReturnType<typeof intVal>] };
    expect(gradeAnswer(pairExp, ['２，−５']).status).toBe('correct');
    expect(gradeAnswer(pairExp, ['2, -5, 1']).status).toBe('incorrect');
  });

  it('grades ratios and detects unreduced ratios', () => {
    const ratioExp = { kind: 'ratio' as const, values: [4, 9] as [number, number] };
    expect(gradeAnswer(ratioExp, ['4', '9']).status).toBe('correct');
    expect(gradeAnswer(ratioExp, ['4:9']).status).toBe('correct');
    expect(gradeAnswer(ratioExp, ['8', '18']).status).toBe('needs_simplification');
    expect(gradeAnswer(ratioExp, ['2', '3']).status).toBe('incorrect');
  });
});

describe('gradeAnswer - polynomial expressions', () => {
  it('accepts equivalent expanded polynomials and rejects unexpanded or uncombined input', () => {
    const exp = { kind: 'expression' as const, canonical: 'x^2-2x-15', form: 'expanded' as const };
    expect(gradeAnswer(exp, ['x²-2x-15']).status).toBe('correct');
    expect(gradeAnswer(exp, ['-15-2x+x^2']).status).toBe('correct');
    expect(gradeAnswer(exp, ['(x+3)(x-5)']).status).toBe('needs_simplification');
    expect(gradeAnswer(exp, ['x^2+3x-5x-15']).status).toBe('needs_simplification');
    expect(gradeAnswer(exp, ['x^2+2x-15']).status).toBe('incorrect');
  });

  it('accepts commutative factored forms and flags partial factorization', () => {
    const exp = {
      kind: 'expression' as const,
      canonical: '2(x+3)(x-3)',
      form: 'factored' as const,
      minLinearFactors: 2,
    };
    expect(gradeAnswer(exp, ['2(x+3)(x-3)']).status).toBe('correct');
    expect(gradeAnswer(exp, ['2(x-3)(x+3)']).status).toBe('correct');
    expect(gradeAnswer(exp, ['2(x²-9)']).status).toBe('needs_simplification');
    expect(gradeAnswer(exp, ['(2x+6)(x-3)']).status).toBe('needs_simplification');
    expect(gradeAnswer(exp, ['2x²-18']).status).toBe('needs_simplification');
    expect(gradeAnswer(exp, ['2(x+9)(x-1)']).status).toBe('incorrect');
  });

  it('accepts squared binomial in both (x-4)² and (x-4)(x-4)', () => {
    const exp = {
      kind: 'expression' as const,
      canonical: '(x-4)^2',
      form: 'factored' as const,
      minLinearFactors: 2,
    };
    expect(gradeAnswer(exp, ['(x-4)²']).status).toBe('correct');
    expect(gradeAnswer(exp, ['(x-4)(x-4)']).status).toBe('correct');
    expect(gradeAnswer(exp, ['(x+4)²']).status).toBe('incorrect');
  });
});
