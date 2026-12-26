import { n, near, type Verifier } from './helpers';

const dice = (test: (a: number, b: number) => boolean) => {
  let c = 0;
  for (let i = 0; i < 36; i += 1) if (test(Math.floor(i / 6) + 1, (i % 6) + 1)) c += 1;
  return c / 36;
};
/** 玉を1つずつ区別して、順序つきの全組を調べる */
const draw = (r: number, w: number, back: boolean, test: (first: string, second: string) => boolean) => {
  const balls = [...Array(r).fill('R'), ...Array(w).fill('W')] as string[];
  let hit = 0;
  let total = 0;
  balls.forEach((a, i) =>
    balls.forEach((b, j) => {
      if (!back && i === j) return;
      total += 1;
      if (test(a, b)) hit += 1;
    }),
  );
  return hit / total;
};

export default {
  dice: (p, ans) => {
    const { mode, t } = p.params;
    near(n(ans[0]), dice((a, b) => [a + b, Math.abs(a - b), a * b][mode!] === t));
  },
  balls: (p, ans) => {
    const { r, w, same } = p.params;
    near(n(ans[0]), draw(r!, w!, false, (a, b) => (a === b) === (same === 1)));
  },
  replace: (p, ans) => {
    const { r, w, back } = p.params;
    near(n(ans[0]), draw(r!, w!, back === 1, (a, b) => a === 'R' && b === 'W'));
  },
  'at-least': (p, ans) => near(n(ans[0]), draw(p.params.r!, p.params.w!, false, (a, b) => a === 'R' || b === 'R')),
  multiple: (p, ans) => near(n(ans[0]), dice((a, b) => Number.isInteger((p.params.k! * a + b) / p.params.d!))),
  distance: (p, ans) => near(n(ans[0]), dice((a, b) => Math.hypot(a, b) <= p.params.radius! + 1e-9)),
  walk: (p, ans) => {
    const { sides, goal } = p.params;
    near(
      n(ans[0]),
      dice((a, b) => {
        let at = 0;
        for (let i = 0; i < a + b; i += 1) at = at + 1 === sides ? 0 : at + 1;
        return at === goal;
      }),
    );
  },
  'b-coins': (_p, ans) => {
    let hit = 0;
    for (let m = 0; m < 8; m += 1) if ((m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) === 2) hit += 1;
    near(n(ans[0]), hit / 8);
  },
  'b-line': (_p, ans) => near(n(ans[0]), dice((a, b) => b === 2 * a - 3)),
  'b-roots': (_p, ans) =>
    near(
      n(ans[0]),
      dice((a, b) => {
        for (let x = -40; x <= 40; x += 1) if (x * x - a * x + b === 0) return true;
        return false;
      }),
    ),
} satisfies Record<string, Verifier>;
