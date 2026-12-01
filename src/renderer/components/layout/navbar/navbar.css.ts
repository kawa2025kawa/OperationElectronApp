// src/renderer/components/layout/navbar/navbar.css.ts

import { style } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/semantic.contract";
import { brandGradientText } from "@renderer/styles/global/surfaces.css";

export const container = style({
  display: "flex",
  alignItems: "center",
  height: "80px",
  paddingInline: "clamp(12px, 2vw, 24px)",
  gap: "clamp(8px, 2vw, 32px)",
  backgroundColor: tokens.color.bg.base,
  boxShadow: tokens.shadow.raised.high,
  zIndex: tokens.zIndex.content,
  position: "relative",
  isolation: "isolate",
  boxSizing: "border-box",
  minWidth: 0,

  "@media": {
    "screen and (max-width: 768px)": {
      height: "64px",
    },
  },
});

export const logoText = style([
  brandGradientText,
  {
    fontSize: tokens.font.size.xl,
    fontWeight: tokens.font.weight.bold,
    letterSpacing: "1px",
    whiteSpace: "nowrap",
    flexShrink: 0,

    "@media": {
      "screen and (max-width: 1024px)": {
        display: "none",
      },
    },
  },
]);

export const centerItem = style({
  flex: 1,
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  isolation: "isolate",
});

export const centerSummaryWrapper = style({
  width: "min(100%, 880px)",
  flexShrink: 1,
  minWidth: 0,
  isolation: "isolate",

  "@media": {
    "screen and (max-width: 680px)": {
      display: "none",
    },
  },
});

export const summaryPlaceholder = style([
  centerSummaryWrapper,
  {
    height: "48px",
  },
]);

export const rightGroup = style({
  display: "flex",
  alignItems: "center",
  gap: tokens.space.sm,
  flexShrink: 0,
  isolation: "isolate",
});