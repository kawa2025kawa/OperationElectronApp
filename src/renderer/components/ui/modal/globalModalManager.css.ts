// src/renderer/components/ui/modal/globalModalManager.css.ts

import { style, styleVariants } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/semantic.contract";

// ============================================================
// Overlay (背景遮蔽)
// ============================================================

export const overlay = style({
  position: "fixed",
  inset: 0,
  zIndex: tokens.zIndex.modal,
  backgroundColor: "rgba(0, 0, 0, 0.72)",
  transition: "opacity 180ms ease-out",
  willChange: "opacity",

  selectors: {
    "&[data-starting-style]": {
      opacity: 0,
    },
    "&[data-ending-style]": {
      opacity: 0,
    },
  },
});

// ============================================================
// Viewport (モーダル配置領域)
// ============================================================

export const viewport = style({
  position: "fixed",
  inset: 0,
  zIndex: tokens.zIndex.modal,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "clamp(8px, 1.5vw, 16px)",
  boxSizing: "border-box",
  overflow: "auto",
  outline: "none",
  isolation: "isolate",
});

// ============================================================
// Modal Window (モーダル外枠)
// ============================================================

export const modalWindow = style({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  backgroundColor: tokens.color.bg.base,
  borderRadius: tokens.radius.lg,
  boxShadow: tokens.shadow.raised.high,
  border: `1px solid ${tokens.color.border.subtle}`,
  outline: "none",
  overflow: "hidden",
  boxSizing: "border-box",
  flexShrink: 0,
  flexGrow: 0,
  maxHeight: "92vh",
  maxWidth: "95vw",
  minWidth: "min(320px, 95vw)",
  opacity: 1,
  transition: "opacity 180ms ease-out",

  // 描画隔離
  isolation: "isolate",
  transform: "translateZ(0)",

  selectors: {
    "&[data-starting-style]": {
      opacity: 0,
    },
    "&[data-ending-style]": {
      opacity: 0,
    },
  },
});

// ============================================================
// Header / Title
// ============================================================

export const header = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "clamp(10px, 1.5vw, 16px) clamp(14px, 2vw, 24px)",
  borderBottom: `1px solid ${tokens.color.border.subtle}`,
  flexShrink: 0,
  gap: tokens.space.md,
  minWidth: 0,
});

export const titleWrapper = style({
  display: "flex",
  alignItems: "center",
  gap: tokens.space.sm,
  minWidth: 0,
  color: tokens.color.text.hover,
});

export const titleIcon = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  color: tokens.color.accent.base,
});

export const title = style({
  margin: 0,
  fontSize: tokens.font.size.lg,
  fontWeight: tokens.font.weight.bold,
  color: tokens.color.text.hover,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

// ============================================================
// Body (スクロール可能なコンテンツ領域)
// ============================================================

export const body = style({
  display: "flex",
  flex: 1,
  flexDirection: "column",
  minHeight: 0,
  minWidth: 0,
  padding: "clamp(12px, 1.8vw, 24px)",
  overflowY: "auto",
  overflowX: "hidden",
  boxSizing: "border-box",
  gap: tokens.space.md,
});

// ============================================================
// Footer (最下部固定アクションエリア)
// ============================================================

export const footer = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  padding: "clamp(10px, 1.5vw, 16px) clamp(14px, 2vw, 24px)",
  borderTop: `1px solid ${tokens.color.border.subtle}`,
  backgroundColor: tokens.color.bg.base,
  flexShrink: 0,
  gap: tokens.space.md,
  minWidth: 0,
});

export const footerContainer = style({
  display: "flex",
  width: "100%",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: tokens.space.md,
  minWidth: 0,
});

export const footerRight = style({
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  justifyContent: "flex-end",
  gap: tokens.space.xs,
  minWidth: 0,
});

// ============================================================
// Message Banner & Variants
// ============================================================

export const messageBanner = style({
  display: "flex",
  alignItems: "center",
  padding: `${tokens.space.sm} ${tokens.space.lg}`,
  margin: `0 clamp(12px, 2vw, 32px) ${tokens.space.md} clamp(12px, 2vw, 32px)`,
  borderRadius: tokens.radius.sm,
  fontSize: tokens.font.size.sm,
  fontWeight: tokens.font.weight.normal,
  lineHeight: 1.5,
  wordBreak: "break-word",
  transition: tokens.transition.normal,
  backdropFilter: `blur(${tokens.glass.blur})`,
});

export const messageTypes = styleVariants({
  info: {
    backgroundColor: tokens.color.bg.frostedGlass,
    color: tokens.color.accent.neonWhite,
    border: `1px solid ${tokens.color.accent.neonWhite}`,
    boxShadow: tokens.shadow.glow.white,
  },
  success: {
    backgroundColor: tokens.color.bg.frostedGlass,
    color: tokens.color.status.success,
    border: `1px solid ${tokens.color.status.success}`,
    boxShadow: tokens.shadow.glow.success,
  },
  error: {
    backgroundColor: tokens.color.bg.frostedGlass,
    color: tokens.color.status.error,
    border: `1px solid ${tokens.color.status.error}`,
    boxShadow: tokens.shadow.glow.error,
  },
  warning: {
    backgroundColor: tokens.color.bg.frostedGlass,
    color: tokens.color.status.running,
    border: `1px solid ${tokens.color.status.running}`,
    boxShadow: tokens.shadow.glow.running,
  },
});