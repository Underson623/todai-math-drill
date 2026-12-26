import React from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Offline mathematical markup renderer.
 * Supports `$...$` inline math segments with `\frac{a}{b}`, `\sqrt{a}`,
 * superscripts (`^2`, `^{10}`, `^\circ`), `\leqq`, `\geqq`, `\pm`, `\angle`,
 * and italic variable styling with zero external CDN dependencies.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const lines = text.split('\n');
  return (
    <span className={className}>
      {lines.map((line, lineIdx) => (
        <React.Fragment key={lineIdx}>
          {lineIdx > 0 && <br />}
          {renderLineWithMath(line)}
        </React.Fragment>
      ))}
    </span>
  );
};

function renderLineWithMath(line: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /\$([^$]+)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<span key={`t-${key++}`}>{line.slice(lastIndex, match.index)}</span>);
    }
    const expr = match[1] ?? '';
    nodes.push(
      <span key={`m-${key++}`} className="math-inline">
        {parseLatexNodes(expr)}
      </span>,
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(<span key={`t-${key++}`}>{line.slice(lastIndex)}</span>);
  }
  return nodes;
}

const SYMBOLS: Record<string, string> = {
  pi: 'π',
  ldots: '…',
  cdots: '⋯',
  Box: '□',
  Leftrightarrow: '⇔',
  div: '÷',
  alpha: 'α',
  beta: 'β',
};

function readBracedGroup(src: string, start: number): { content: string; nextIndex: number } {
  if (src[start] !== '{') {
    return { content: src[start] ?? '', nextIndex: start + 1 };
  }
  let depth = 1;
  let i = start + 1;
  while (i < src.length && depth > 0) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') depth -= 1;
    i += 1;
  }
  return { content: src.slice(start + 1, i - 1), nextIndex: i };
}

function parseLatexNodes(src: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < src.length) {
    const ch = src[i]!;

    if (ch === '\\') {
      // Escaped space `\ `
      if (src[i + 1] === ' ') {
        nodes.push(
          <span key={`sp-${key++}`} className="inline-block w-[0.28em]" aria-hidden="true" />,
        );
        i += 2;
        continue;
      }
      // Escaped symbols `\%` `\{` `\}`
      if (src[i + 1] === '%' || src[i + 1] === '{' || src[i + 1] === '}') {
        nodes.push(<span key={`esc-${key++}`}>{src[i + 1]}</span>);
        i += 2;
        continue;
      }
      // Read command name
      let j = i + 1;
      while (j < src.length && /[a-zA-Z]/.test(src[j]!)) j += 1;
      const cmd = src.slice(i + 1, j);
      i = j;

      if (cmd === 'frac') {
        const num = readBracedGroup(src, i);
        const den = readBracedGroup(src, num.nextIndex);
        i = den.nextIndex;
        nodes.push(
          <span key={`frac-${key++}`} className="math-frac">
            <span className="math-frac-num">{parseLatexNodes(num.content)}</span>
            <span className="math-frac-den">{parseLatexNodes(den.content)}</span>
          </span>,
        );
      } else if (cmd === 'sqrt') {
        const body = readBracedGroup(src, i);
        i = body.nextIndex;
        nodes.push(
          <span key={`sqrt-${key++}`} className="math-sqrt">
            <span className="math-sqrt-sign" aria-hidden="true">
              <svg
                viewBox="0 0 12 20"
                className="h-[1.15em] w-[0.68em] shrink-0 overflow-visible"
                fill="none"
              >
                <path
                  d="M1 11.5L4.2 18.5L10.8 1.2H12"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="math-sqrt-body">{parseLatexNodes(body.content)}</span>
          </span>,
        );
      } else if (cmd === 'leqq' || cmd === 'le') {
        nodes.push(<span key={`sym-${key++}`} className="mx-[0.12em]">≦</span>);
      } else if (cmd === 'geqq' || cmd === 'ge') {
        nodes.push(<span key={`sym-${key++}`} className="mx-[0.12em]">≧</span>);
      } else if (cmd === 'pm') {
        nodes.push(<span key={`sym-${key++}`} className="mr-[0.04em]">±</span>);
      } else if (cmd === 'angle') {
        nodes.push(<span key={`sym-${key++}`}>∠</span>);
      } else if (cmd === 'circ') {
        nodes.push(<span key={`sym-${key++}`}>°</span>);
      } else if (cmd === 'times') {
        nodes.push(<span key={`sym-${key++}`} className="mx-[0.1em]">×</span>);
      } else if (cmd in SYMBOLS) {
        nodes.push(<span key={`sym-${key++}`} className="mx-[0.1em]">{SYMBOLS[cmd]}</span>);
      } else {
        nodes.push(<span key={`cmd-${key++}`}>{cmd}</span>);
      }
      continue;
    }

    if (ch === '^') {
      if (src.slice(i + 1).startsWith('\\circ')) {
        nodes.push(<span key={`deg-${key++}`}>°</span>);
        i += 6;
      } else {
        const sup = readBracedGroup(src, i + 1);
        i = sup.nextIndex;
        nodes.push(
          <sup key={`sup-${key++}`} className="math-sup">
            {parseLatexNodes(sup.content)}
          </sup>,
        );
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '=' || ch === ':') {
      const prev = src[i - 1];
      const isUnaryMinus =
        ch === '-' && (i === 0 || prev === '(' || prev === '=' || prev === ',' || prev === ' ');
      if (isUnaryMinus) {
        nodes.push(<span key={`u-${key++}`}>−</span>);
      } else {
        nodes.push(
          <span key={`op-${key++}`} className="mx-[0.14em]">
            {ch === '-' ? '−' : ch}
          </span>,
        );
      }
      i += 1;
      continue;
    }

    if (ch === ' ') {
      i += 1;
      continue;
    }

    // Italicize single algebraic variables (keep uppercase geometric names like AB, BD, DC, CAB upright)
    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < src.length && /[a-zA-Z]/.test(src[j]!)) j += 1;
      const word = src.slice(i, j);
      if (word.length === 1 && /[a-zD]/.test(word)) {
        nodes.push(
          <span key={`v-${key++}`} className="math-var">
            {word}
          </span>,
        );
      } else if (/^[xyabpqmn]+$/.test(word) && word.length <= 2) {
        nodes.push(
          <span key={`v-${key++}`} className="math-var">
            {word}
          </span>,
        );
      } else {
        nodes.push(<span key={`w-${key++}`}>{word}</span>);
      }
      i = j;
      continue;
    }

    // Digits and punctuation
    let j = i + 1;
    while (j < src.length && /[0-9.]/.test(src[j]!) && /[0-9.]/.test(ch)) j += 1;
    nodes.push(<span key={`c-${key++}`}>{src.slice(i, j)}</span>);
    i = j;
  }

  return nodes;
}

/** Formats raw keypad text (e.g. `x^2-6x+9`, `-2√3`) cleanly for the live answer display */
export function renderRawMathPreview(raw: string): React.ReactNode {
  if (!raw) return null;
  const display = raw.replace(/\^2/g, '²').replace(/-/g, '−');
  return <span className="tabular-nums tracking-wide">{display}</span>;
}
