// src/renderer/components/layout/footer/footer.css.ts

import { style } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/semantic.contract";

export const footerContainer = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  height: "4.5rem",
  paddingInline: "clamp(12px, 2vw, 32px)",
  gap: "clamp(8px, 1.5vw, 24px)",
  flexShrink: 0,
  backgroundColor: tokens.color.bg.base,
  boxShadow: tokens.shadow.raised.low,
  borderTop: `1px solid ${tokens.color.border.subtle}`,
  zIndex: 10,
  boxSizing: "border-box",
  minWidth: 0,

  "@media": {
    "screen and (max-width: 768px)": {
      height: "3.75rem",
    },
  },
});

export const copyrightText = style({
  color: tokens.color.text.base,
  fontSize: tokens.font.size.xs,
  fontWeight: tokens.font.weight.medium,
  letterSpacing: "0.05em",
  opacity: 0.8,
  whiteSpace: "nowrap",
  flexShrink: 0,

  "@media": {
    "screen and (max-width: 680px)": {
      display: "none",
    },
  },
});

export const centerSearchWrapper = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flex: "1 1 400px",
  maxWidth: "400px",
  minWidth: 0,
});

export const controlsContainer = style({
  display: "flex",
  alignItems: "center",
  gap: "clamp(6px, 1vw, 16px)",
  flexShrink: 0,
});