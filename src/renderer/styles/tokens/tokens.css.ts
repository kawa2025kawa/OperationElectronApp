// src/renderer/styles/tokens/tokens.css.ts

import { createGlobalTheme } from "@vanilla-extract/css";

/* ============================================================
- Status Colors, Tints & Glow
- ============================================================ */

const statusColors = {
  total: "rgba(255, 255, 255, 1)",
  success: "rgba(74, 222, 128, 1)",
  running: "rgba(250, 204, 21, 1)",
  needsAction: "rgba(255, 136, 0, 1)",
  ready: "rgba(226, 53, 140, 1)",
  waiting: "rgba(96, 165, 250, 1)",
  scheduled: "rgba(148, 163, 184, 1)",
  error: "rgba(248, 113, 113, 1)",
} as const;

const statusTints = {
  success: "rgba(74, 222, 128, 0.1)",
  warning: "rgba(250, 204, 21, 0.1)",
  error: "rgba(248, 113, 113, 0.1)",
} as const;

const statusGlow = {
  total: "0 0 12px rgba(255, 255, 255, 0.5)",
  error: "0 0 12px rgba(255, 80, 80, 0.5)",
  success: "0 0 12px rgba(74, 222, 128, 0.5)",
  needsAction: "0 0 14px rgba(255, 115, 0, 0.8)",
  running: "0 0 12px rgba(250, 204, 21, 0.5)",
  ready: "0 0 12px rgba(226, 53, 140, 0.5)",
  waiting: "0 0 12px rgba(96, 165, 250, 0.5)",
  scheduled: "0 0 12px rgba(148, 163, 184, 0.5)",
} as const;

const raisedShadow = {
  low: "3px 3px 6px rgba(0, 0, 0, 0.5), -2px -2px 6px rgba(255, 255, 255, 0.08)",
  md: "5px 5px 10px rgba(0, 0, 0, 0.6), -3px -3px 8px rgba(255, 255, 255, 0.1)",
  high: "8px 8px 16px rgba(0, 0, 0, 0.8), -5px -5px 12px rgba(255, 255, 255, 0.12)",
} as const;

const glowCyan = "0 0 10px rgba(0, 220, 255, 0.6)";

/* ============================================================
- Global Tokens (:root)
- ============================================================ */

export const tokens = createGlobalTheme(":root", {
  color: {
    bg: {
      /** アプリ全体のベース背景 */
      base: "rgba(30, 34, 39, 1)",
      /** ハイライト・ホバー用のすりガラス調背景 */
      frostedGlass: "rgba(255, 255, 255, 0.1)",
    },

    text: {
      /** 通常文字 */
      base: "rgba(161, 162, 164, 1)",
      /** hover / emphasis */
      hover: "rgba(235, 235, 235, 1)",
      /** Accent 背景上の文字 */
      onAccent: "rgba(255, 255, 255, 1)",
    },

    border: {
      /** 通常境界線 */
      default: "rgba(255, 255, 255, 0.08)",
      /** より明確な境界線 */
      subtle: "rgba(0, 0, 0, 0.6)",
      /** Accent 境界線 */
      accent: "rgba(0, 200, 180, 1)",
      /** ハイライト時の内側境界線 */
      highlight: "rgba(255, 255, 255, 0.08)",
    },

    accent: {
      /** Primary accent */
      base: "rgba(0, 200, 180, 1)",
      /** Accent hover */
      hover: "rgba(0, 180, 160, 1)",
      /** Neon cyan */
      neonCyan: "rgba(0, 220, 255, 1)",
      /** Neon pink */
      neonPink: "rgba(255, 60, 200, 1)",
      /** Neon white */
      neonWhite: "rgba(255, 255, 255, 1)",
    },

    status: statusColors,
    statusTint: statusTints,

    /** カレンダー曜日・祝日カラー */
    calendar: {
      saturday: "#3b9eff",
      holiday: "#ff4d4f",
    },
  },

  glass: {
    surface: "rgba(20, 20, 25, 0.6)",
    surfaceSubtle: "rgba(0, 0, 0, 0.28)",
    border: "rgba(255, 255, 255, 0.08)",
    blur: "18px",

    contextMenu: {
      surface: "rgba(18, 20, 24, 0.1)",
      border: "#000000",
      blur: "20px",
      saturation: "180%",
    },
  },

  gradient: {
    brand:
      "linear-gradient(90deg, rgba(12, 235, 235, 1), rgba(32, 227, 178, 1), rgba(41, 255, 198, 1))",
  },

  shadow: {
    highlight:
      "inset 0 0 0 1px rgba(255, 255, 255, 0.08), 0 2px 8px rgba(0, 0, 0, 0.12)",

    contextMenu:
      "0 0 0 1px rgba(0, 0, 0, 0.8), 0 12px 36px rgba(0, 0, 0, 0.7), 0 4px 12px rgba(0, 0, 0, 0.5)",

    raised: raisedShadow,

    pressed: {
      low: "inset 3px 3px 6px rgba(0, 0, 0, 0.6), inset -2px -2px 6px rgba(255, 255, 255, 0.08)",
      md: "inset 5px 5px 10px rgba(0, 0, 0, 0.8), inset -3px -3px 8px rgba(255, 255, 255, 0.1)",
      high: "inset 10px 10px 20px rgba(0, 0, 0, 0.9), inset -8px -8px 16px rgba(255, 255, 255, 0.05)",
    },

    glow: {
      brand: "0 0 12px rgba(0, 200, 180, 0.5)",
      cyan: glowCyan,
      white: "0 0 14px rgba(255, 255, 255, 0.8)",
      ...statusGlow,
    },

    /** ホバー・アクティブ時の発光＋浮き上がり合成シャドウ */
    glowRaised: {
      md: `${glowCyan}, ${raisedShadow.md}`,
      high: `${glowCyan}, ${raisedShadow.high}`,
    },
  },

  font: {
    base: "'Inter', 'Noto Sans JP', sans-serif",
    mono: "'JetBrains Mono', monospace",

    size: {
      xs: "0.75rem",
      sm: "0.875rem",
      md: "1rem",
      lg: "1.125rem",
      xl: "1.25rem",
    },

    fluid: {
      sm: "clamp(12px, 1.8vmin, 14px)",
      md: "clamp(16px, 2.2vmin, 20px)",
      tabLg: "clamp(0.9rem, 1.2vw, 1.05rem)",
    },

    weight: {
      normal: "500",
      medium: "700",
      bold: "900",
    },
  },

  space: {
    xs: "0.25rem",
    sm: "0.5rem",
    md: "0.75rem",
    lg: "1rem",
    xl: "1.5rem",
  },

  size: {
    /** ボタン・タブバー等の標準コントロール高さ */
    controlHeight: "40px",
    /** 大きめタブバー等のコントロール高さ */
    controlHeightLg: "48px",
    /** テーブルの標準行・単層ヘッダー高さ */
    tableRowHeight: "56px",
    /** グループヘッダーを持つテーブルのヘッダー高さ */
    tableHeaderGroupHeight: "64px",
    /** ラベル・バッジ等の標準固定幅 */
    badgeWidth: "120px",
  },

  radius: {
    sm: "6px",
    md: "10px",
    lg: "16px",
    full: "9999px",
  },

  transition: {
    fast: "0.18s cubic-bezier(0.4, 0, 0.2, 1)",
    normal: "0.8s cubic-bezier(0.25, 0.8, 0.25, 1)",
    ease: "0.3s ease-out",
    /** ネオングロー発光・境界線ハイライト用トランジション */
    glow: "0.8s cubic-bezier(0.25, 0.8, 0.25, 1)",
  },

  zIndex: {
    base: "0",
    under: "1",
    content: "10",
    dropdown: "200",
    contextMenu: "500",
    overlay: "900",
    modal: "1000",
    toast: "1100",
    tooltip: "1200",
    globalOverlay: "1300",
  },
});