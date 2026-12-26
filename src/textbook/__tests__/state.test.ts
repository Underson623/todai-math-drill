import { describe, expect, it } from 'vitest';
import { addDays, applyReview, dueReviews, type ReviewEntry } from '../state';
import { gradeFields, DECIMAL_GUIDE, COMMA_GUIDE } from '../answer';
import { int, frac, surd } from '../surd';
import type { Field } from '../types';

const value = (answer = frac(15, 2)): Field => ({ type: 'value', label: 'x', answer });
const set = (answers: ReturnType<typeof int>[]): Field => ({ type: 'set', label: 'x', answers });
const grade = (f: Field, input: string) => gradeFields([f], [input]).status;

describe('復習の期限（3日後・14日後）', () => {
  const source = { key: 'tb:u/g', sourceId: 'u/g', unitId: 'u', label: 'l' };
  it('誤答の3日後と14日後に期限が来て、2回解けたら終わる', () => {
    let r: ReviewEntry[] = applyReview([], source, false, '2030-01-30');
    expect(r[0]!.due).toBe('2030-02-02');
    expect(dueReviews(r, '2030-02-01')).toHaveLength(0);
    expect(applyReview(r, source, true, '2030-02-01')).toBe(r);
    expect(dueReviews(r, '2030-02-02')).toHaveLength(1);
    r = applyReview(r, source, true, '2030-02-02');
    expect(r[0]!.due).toBe('2030-02-13');
    expect(addDays('2030-01-30', 14)).toBe('2030-02-13');
    r = applyReview(r, source, true, '2030-02-13');
    expect(r[0]!.done).toBe(true);
    expect(dueReviews(r, '2030-12-31')).toHaveLength(0);
    r = applyReview(r, source, false, '2030-03-01');
    expect(r).toHaveLength(1);
    expect(r[0]!.done).toBeUndefined();
  });
});

describe('教科書の採点', () => {
  it('分数・全角・等しい書き方', () => {
    for (const s of ['15/2', '１５／２', '(15)/(2)', ' 15 / 2 ']) expect(grade(value(), s), s).toBe('correct');
    expect(grade(value(), '30/4')).toBe('needs_simplification');
    expect(grade(value(frac(-4, 3)), '−4/3')).toBe('correct');
    expect(grade(value(), '15')).toBe('incorrect');
  });

  it('小数や「7,5」は不正解にする前に案内する', () => {
    for (const s of ['7.5', '７．５']) {
      expect(gradeFields([value()], [s])).toMatchObject({ status: 'format', message: DECIMAL_GUIDE });
    }
    expect(gradeFields([value()], ['7,5'])).toMatchObject({ status: 'format', message: COMMA_GUIDE });
    expect(gradeFields([value()], ['7、5'])).toMatchObject({ status: 'format' });
    // 2解を答える欄では「7,5」は2つの解
    expect(grade(set([int(5), int(7)]), '7,5')).toBe('correct');
    expect(grade(set([frac(3, 2), int(1)]), '1.5,1')).toBe('format');
  });

  it('解の順序・±・重解・根号', () => {
    const f = set([surd(3, 1, 5), surd(3, -1, 5)]);
    for (const s of ['3±√5', '3+-√5', '3+√5,3-√5', '3-√5，3+√5', 'x=3±√5', '３±√５']) expect(grade(f, s), s).toBe('correct');
    expect(grade(f, '3+√5')).toBe('incorrect');
    expect(grade(f, '(6±2√5)/2')).toBe('needs_simplification');
    expect(grade(f, '3±√20')).toBe('incorrect');
    const g = set([surd(-3, 1, 13, 2), surd(-3, -1, 13, 2)]);
    expect(grade(g, '(-3±√13)/2')).toBe('correct');
    expect(grade(g, '-3/2±√13/2')).toBe('correct');
    expect(grade(set([int(3), int(3)]), '3')).toBe('correct');
    expect(grade(set([int(0), int(4)]), '4、0')).toBe('correct');
    expect(grade(value(surd(0, 2, 3)), '√12')).toBe('needs_simplification');
    expect(grade(value(surd(0, 2, 2)), '4/√2')).toBe('needs_simplification');
    expect(grade(value(surd(-3, 1, 10)), '√10-3')).toBe('correct');
  });

  it('比と選択と式', () => {
    const r: Field = { type: 'ratio', label: 'r', answer: [2, 3] };
    expect(grade(r, '2:3')).toBe('correct');
    expect(grade(r, '２：３')).toBe('correct');
    expect(grade(r, '4:6')).toBe('needs_simplification');
    expect(grade(r, '3:2')).toBe('incorrect');
    const c: Field = { type: 'choice', label: 'c', options: ['a', 'b'], correct: 1 };
    expect(grade(c, '1')).toBe('correct');
    expect(grade(c, '0')).toBe('incorrect');
    const e: Field = { type: 'expr', label: 'e', canonical: '(x+2)(x-3)', form: 'factored', minLinearFactors: 2 };
    expect(grade(e, '(x-3)(x+2)')).toBe('correct');
    expect(grade(e, 'x^2-x-6')).toBe('needs_simplification');
  });
});
