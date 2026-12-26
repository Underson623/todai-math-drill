import React from 'react';
import { CornerDownLeft, Delete } from 'lucide-react';

interface Props {
  /** 式を入力する欄のときだけ文字キーを出す */
  withLetters: boolean;
  canSubmit: boolean;
  submitLabel: string;
  onToken: (t: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSubmit: () => void;
}

const BASE =
  'min-h-[44px] rounded-[10px] font-semibold flex items-center justify-center select-none active:scale-[0.98] text-[19px]';
const DIGIT = `${BASE} bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] tabular-nums`;
const OP = `${BASE} bg-[var(--bg-key-alt)] text-[var(--ink)]`;

export const TbKeypad: React.FC<Props> = (p) => {
  const key = (label: string, cls: string, aria?: string, token = label) => (
    <button key={label} type="button" className={cls} aria-label={aria} onClick={() => p.onToken(token)}>
      {label}
    </button>
  );
  return (
    <div className="grid grid-cols-5 gap-[6px]" role="group" aria-label="解答キー">
      {p.withLetters && [
        key('x', OP),
        key('y', OP),
        key('²', OP, '2乗'),
        key('(', OP),
        key(')', OP),
      ]}
      {['7', '8', '9'].map((d) => key(d, DIGIT))}
      {key('√', OP, 'ルート')}
      <button type="button" className={OP} onClick={p.onBackspace} aria-label="1文字削除">
        <Delete className="w-5 h-5" aria-hidden="true" />
      </button>
      {['4', '5', '6'].map((d) => key(d, DIGIT))}
      {key('/', OP, '分数の線')}
      <button type="button" className={`${OP} !text-[13px]`} onClick={p.onClear}>
        全消去
      </button>
      {['1', '2', '3'].map((d) => key(d, DIGIT))}
      {key('−', OP, 'マイナス', '-')}
      {key('±', OP, 'プラスマイナス')}
      {key('0', DIGIT)}
      {key(',', OP, 'コンマ')}
      {key(':', OP, '比の記号')}
      {key('+', OP)}
      <button
        type="button"
        onClick={p.onSubmit}
        disabled={!p.canSubmit}
        className={`${BASE} !text-[14px] gap-1 whitespace-nowrap ${
          p.canSubmit
            ? 'bg-[var(--accent)] text-[var(--on-accent)]'
            : 'bg-[var(--bg-key-alt)] text-[var(--ink-muted)]'
        }`}
      >
        <CornerDownLeft className="tb-submit-icon w-4 h-4 shrink-0" aria-hidden="true" />
        {p.submitLabel}
      </button>
    </div>
  );
};
