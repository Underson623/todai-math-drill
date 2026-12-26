import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { DifficultyLevel } from '../../engine/types';
import { difficultyLabel } from '../../textbook/label';
import { safeSvg } from '../../textbook/safeSvg';
import { MathText } from '../MathText';

export const Figure: React.FC<{ svg?: string }> = ({ svg }) => {
  const safe = safeSvg(svg);
  return safe ? (
    <div className="tb-figure flex justify-center overflow-x-auto" dangerouslySetInnerHTML={{ __html: safe }} />
  ) : null;
};

export const Difficulty: React.FC<{ level: DifficultyLevel }> = ({ level }) => (
  <span className="text-[12px] font-medium text-[var(--accent)] whitespace-nowrap">
    {difficultyLabel(level)}
  </span>
);

export const TextLines: React.FC<{ lines: string[]; className?: string }> = ({ lines, className }) => (
  <div className={className ?? 'space-y-1.5'}>
    {lines.map((line, i) => (
      <p key={i} className="leading-relaxed">
        <MathText text={line} />
      </p>
    ))}
  </div>
);

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <section
    className={`rounded-[12px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 ${className}`}
  >
    {children}
  </section>
);

export const Header: React.FC<{ title: string; onBack: () => void; right?: React.ReactNode }> = ({
  title,
  onBack,
  right,
}) => (
  <header className="shrink-0 sticky top-0 z-20 safe-top bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-3 pb-2 flex items-center gap-2">
    <button
      type="button"
      onClick={onBack}
      className="min-h-[44px] min-w-[44px] rounded-[10px] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
      aria-label="戻る"
    >
      <ArrowLeft className="w-5 h-5" aria-hidden="true" />
    </button>
    <h1 className="flex-1 min-w-0 truncate text-[16px] font-bold">{title}</h1>
    {right}
  </header>
);

export const primaryButton =
  'min-h-[48px] rounded-[10px] bg-[var(--accent)] text-[var(--on-accent)] font-semibold text-[15px] flex items-center justify-center gap-2 px-4 disabled:opacity-45';
export const secondaryButton =
  'min-h-[44px] rounded-[10px] bg-[var(--bg-elevated)] border border-[var(--accent)] text-[var(--accent)] font-semibold text-[14px] flex items-center justify-center gap-2 px-3';
