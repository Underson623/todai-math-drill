---
version: alpha
name: Math Sprint Design System
description: Mobile-first, high-contrast commuter mathematics drill PWA design specification for one-handed portrait use.
---

# Math Sprint DESIGN.md

## Overview

Math Sprint は通勤中のスマートフォン縦画面（375px〜430px）で片手操作し、計算反復に集中するための PWA 学習ツールである。装飾や過剰な演出を省き、紙の問題集と精密なストップウォッチを組み合わせた道具として設計する。朝の明るい車内向けのライトモードと、夜の暗い車内向けのダークモードを切り替え、どちらも本文コントラスト比 4.5:1 以上を満たす。

## Colors

背景と面の明度差で階層を示し、主アクセントに深いコバルトブルーを 1 色だけ使う。判定結果（正解・要簡単化・誤答）は色だけでなくアイコンと文言を併用して伝える。

```yaml
colors:
  primary: "#1D4ED8"
  on-primary: "#FFFFFF"
  primary-dark: "#60A5FA"
  on-primary-dark: "#081224"
  success: "#047857"
  success-dark: "#34D399"
  warning: "#B45309"
  warning-dark: "#FBBF24"
  danger: "#BE123C"
  danger-dark: "#FB7185"
  light:
    surface: "#F6F8FA"
    surface-elevated: "#FFFFFF"
    surface-subtle: "#EDF2F7"
    surface-key: "#FFFFFF"
    surface-key-alt: "#E2E8F0"
    ink: "#0F172A"
    ink-secondary: "#475569"
    ink-muted: "#64748B"
    border: "#CBD5E1"
    border-subtle: "#E2E8F0"
    success-bg: "#ECFDF5"
    warning-bg: "#FFFBEB"
    danger-bg: "#FFF1F2"
  dark:
    surface: "#0B111A"
    surface-elevated: "#131C29"
    surface-subtle: "#1A2536"
    surface-key: "#1C283A"
    surface-key-alt: "#243247"
    ink: "#F1F5F9"
    ink-secondary: "#CBD5E1"
    ink-muted: "#94A3B8"
    border: "#2E3F57"
    border-subtle: "#1E2B3E"
    success-bg: "#062C22"
    warning-bg: "#332207"
    danger-bg: "#360E1B"
```

## Typography

オフライン PWA として通信なしで確実に描画するため、日本語可読性の高いシステムサンセリフ体と、数式変数用のセリフ体を組み合わせる。タイマー・問数・統計数値にはすべて等幅数字（`tabular-nums`）を適用する。

```yaml
typography:
  display-math:
    fontFamily: "\"Hiragino Sans\", \"Yu Gothic UI\", \"Noto Sans JP\", system-ui, sans-serif"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "\"Hiragino Sans\", \"Yu Gothic UI\", \"Noto Sans JP\", system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: -0.01em
  body-md:
    fontFamily: "\"Hiragino Sans\", \"Yu Gothic UI\", \"Noto Sans JP\", system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "\"Hiragino Sans\", \"Yu Gothic UI\", \"Noto Sans JP\", system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: "\"Hiragino Sans\", \"Yu Gothic UI\", \"Noto Sans JP\", system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.2
  keypad-digit:
    fontFamily: "\"Inter\", \"SF Pro Display\", \"Segoe UI\", system-ui, sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
```

## Layout

スマートフォン縦画面（375px〜430px）を基準とし、デスクトップ表示では最大幅 430px の中央カラムに収める。計算画面は `100dvh` とセーフエリア（`env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`）に固定し、問題表示・解答欄・片手テンキーが縦スクロールなしで 1 画面に収まる構成を守る。全ボタンのタッチターゲットは最小 44px × 44px とする。

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  touch-min: 44px
  keypad-gap: 6px
  container-max: 430px
```

## Elevation & Depth

影を多用せず、背景色・面色・1px 境界線の組み合わせで階層を表現する。ボーダーと広い影を同時に重ねない。

## Shapes

情報密度の高い学習画面で視界を散らさないため、控えめな角丸（8px〜14px）に統一する。

```yaml
rounded:
  sm: 6px
  md: 10px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

入力応答は 100ms 以内に完了させ、問題切替やフィードバック表示のテンポを妨げない。`prefers-reduced-motion: reduce` の環境ではアニメーションを無効にする。

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-in
```

## Voice & Content Strategy

- 文体は簡潔で直接的な日本語に統一し、過剰な装飾や感嘆符の乱用を避ける。
- ボタンラベルは操作結果が明確な動詞または短い名詞にする（「練習を始める」「決定」「進捗サマリーをコピー」）。
- 判定メッセージは原因と次の行動を示す（未約分・未有理化時は「値は合っていますが、最後まで簡単化（約分／有理化）してください」と案内する）。
- 数値・秒数・正答率は等幅数字で桁を揃える。

## Components

標準技術スタックは Vite + React + TypeScript + Tailwind CSS + Lucide Icons + Vitest とする。アイコンは Lucide Icons に統一し、PWA アプリアイコンはカスタム SVG と 192×192 / 512×512 PNG を同梱する。

```yaml
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: 48px
  keypad-button:
    backgroundColor: "{colors.light.surface-key}"
    textColor: "{colors.light.ink}"
    rounded: "{rounded.md}"
    height: 48px
  answer-slot:
    backgroundColor: "{colors.light.surface-elevated}"
    textColor: "{colors.light.ink}"
    rounded: "{rounded.md}"
    height: 52px
```

## Do's and Don'ts

- 計算画面で OS 標準キーボードを開かず、下部固定のカスタムテンキーまたはミニ式パッドを使う。
- 計算画面の 390×844 表示で縦スクロールを発生させない。
- すべてのボタンに 44×44px 以上のタップ領域と `touch-action: manipulation` を設定する。
- 紫グラデーション、装飾用の絵文字、見出し上の無意味な英字ラベル、片側だけの帯線カードを使わない。
- 正誤・警告の状態は色だけで示さず、アイコンとテキストを併記する。
