import React from 'react';
import { ArrowRightLeft, CornerDownLeft, Delete } from 'lucide-react';
import type { KeypadMode } from '../engine/types';

interface MathKeypadProps {
  mode: KeypadMode;
  hasTwoSlots: boolean;
  expressionVars?: ('x' | 'y')[];
  disabled?: boolean;
  canSubmit: boolean;
  submitLabel?: string;
  onToken: (token: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSwitchSlot?: () => void;
  onSubmit: () => void;
}

const KEY_BASE =
  'min-h-[46px] rounded-[10px] font-semibold flex items-center justify-center select-none transition-colors duration-100 active:scale-[0.98] disabled:opacity-45';

export const MathKeypad: React.FC<MathKeypadProps> = ({
  mode,
  hasTwoSlots,
  expressionVars = ['x'],
  disabled = false,
  canSubmit,
  submitLabel = '決定',
  onToken,
  onBackspace,
  onClear,
  onSwitchSlot,
  onSubmit,
}) => {
  if (mode === 'expression') {
    const showY = expressionVars.includes('y');
    return (
      <div
        className="grid grid-cols-5 gap-[6px] pt-1"
        role="group"
        aria-label="数式入力パッド"
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken('(')}
          className={`${KEY_BASE} min-h-[44px] bg-[var(--bg-key-alt)] text-[var(--ink)] text-[18px]`}
        >
          (
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken(')')}
          className={`${KEY_BASE} min-h-[44px] bg-[var(--bg-key-alt)] text-[var(--ink)] text-[18px]`}
        >
          )
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken('x')}
          className={`${KEY_BASE} min-h-[44px] bg-[var(--accent-soft)] text-[var(--accent)] text-[19px] font-serif italic`}
        >
          x
        </button>
        <button
          type="button"
          disabled={disabled || !showY}
          onClick={() => onToken('y')}
          className={`${KEY_BASE} min-h-[44px] bg-[var(--accent-soft)] text-[var(--accent)] text-[19px] font-serif italic`}
        >
          y
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken('²')}
          className={`${KEY_BASE} min-h-[44px] bg-[var(--bg-key-alt)] text-[var(--ink)] text-[19px]`}
          aria-label="2乗"
        >
          ²
        </button>

        {(['7', '8', '9'] as const).map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => onToken(d)}
            className={`${KEY_BASE} bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] text-[20px] tabular-nums`}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken('+')}
          className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink)] text-[20px]`}
        >
          +
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onBackspace}
          aria-label="1文字削除"
          className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink)]`}
        >
          <Delete className="w-5 h-5" aria-hidden="true" />
        </button>

        {(['4', '5', '6'] as const).map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => onToken(d)}
            className={`${KEY_BASE} bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] text-[20px] tabular-nums`}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken('-')}
          className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink)] text-[20px]`}
        >
          −
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onClear}
          className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink-secondary)] text-[13px]`}
        >
          全消去
        </button>

        {(['1', '2', '3', '0'] as const).map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => onToken(d)}
            className={`${KEY_BASE} bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] text-[20px] tabular-nums`}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken('x²')}
          className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink)] text-[16px]`}
        >
          x²
        </button>

        <button
          type="button"
          disabled={disabled || !canSubmit}
          onClick={onSubmit}
          className={`${KEY_BASE} col-span-5 min-h-[48px] text-[16px] gap-2 disabled:opacity-100 ${
            disabled || !canSubmit
              ? 'bg-[var(--bg-key-alt)] text-[var(--ink-muted)]'
              : 'bg-[var(--accent)] text-[var(--on-accent)]'
          }`}
        >
          <CornerDownLeft className="w-4 h-4" aria-hidden="true" />
          <span>{submitLabel}</span>
        </button>
      </div>
    );
  }

  // Standard 4-column math keypad for numeric / radical / two-roots / pair / range / ratio
  return (
    <div
      className="grid grid-cols-4 gap-[6px] pt-1"
      role="group"
      aria-label="計算入力テンキー"
    >
      {/* Row 1: Math symbols */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onToken('-')}
        aria-label="マイナス"
        className={`${KEY_BASE} min-h-[44px] bg-[var(--bg-key-alt)] text-[var(--ink)] text-[20px]`}
      >
        −
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onToken('/')}
        aria-label="分数スラッシュ"
        className={`${KEY_BASE} min-h-[44px] bg-[var(--bg-key-alt)] text-[var(--ink)] text-[19px]`}
      >
        /
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onToken('√')}
        aria-label="ルート"
        className={`${KEY_BASE} min-h-[44px] bg-[var(--bg-key-alt)] text-[var(--ink)] text-[19px]`}
      >
        √
      </button>
      {hasTwoSlots ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onSwitchSlot}
          className={`${KEY_BASE} min-h-[44px] bg-[var(--accent-soft)] text-[var(--accent)] text-[13px] gap-1`}
        >
          <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
          <span>次の欄</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onToken('±')}
          aria-label="プラスマイナス"
          className={`${KEY_BASE} min-h-[44px] bg-[var(--bg-key-alt)] text-[var(--ink)] text-[19px]`}
        >
          ±
        </button>
      )}

      {/* Row 2: 7 8 9 Delete */}
      {(['7', '8', '9'] as const).map((d) => (
        <button
          key={d}
          type="button"
          disabled={disabled}
          onClick={() => onToken(d)}
          className={`${KEY_BASE} bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] text-[21px] tabular-nums`}
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={onBackspace}
        aria-label="1文字削除"
        className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink)]`}
      >
        <Delete className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Row 3: 4 5 6 Clear */}
      {(['4', '5', '6'] as const).map((d) => (
        <button
          key={d}
          type="button"
          disabled={disabled}
          onClick={() => onToken(d)}
          className={`${KEY_BASE} bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] text-[21px] tabular-nums`}
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={onClear}
        className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink-secondary)] text-[13px]`}
      >
        全消去
      </button>

      {/* Row 4: 1 2 3 Comma */}
      {(['1', '2', '3'] as const).map((d) => (
        <button
          key={d}
          type="button"
          disabled={disabled}
          onClick={() => onToken(d)}
          className={`${KEY_BASE} bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] text-[21px] tabular-nums`}
        >
          {d}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onToken(hasTwoSlots ? '±' : ',')}
        aria-label={hasTwoSlots ? 'プラスマイナス' : 'コンマ'}
        className={`${KEY_BASE} bg-[var(--bg-key-alt)] text-[var(--ink)] text-[20px]`}
      >
        {hasTwoSlots ? '±' : ','}
      </button>

      {/* Row 5: 0 (wide) + Submit (wide) */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onToken('0')}
        className={`${KEY_BASE} col-span-2 min-h-[48px] bg-[var(--bg-key)] border border-[var(--border-subtle)] text-[var(--ink)] text-[21px] tabular-nums`}
      >
        0
      </button>
      <button
        type="button"
        disabled={disabled || !canSubmit}
        onClick={onSubmit}
        className={`${KEY_BASE} col-span-2 min-h-[48px] text-[16px] gap-1.5 disabled:opacity-100 ${
          disabled || !canSubmit
            ? 'bg-[var(--bg-key-alt)] text-[var(--ink-muted)]'
            : 'bg-[var(--accent)] text-[var(--on-accent)]'
        }`}
      >
        <CornerDownLeft className="w-4 h-4" aria-hidden="true" />
        <span>{submitLabel}</span>
      </button>
    </div>
  );
};
