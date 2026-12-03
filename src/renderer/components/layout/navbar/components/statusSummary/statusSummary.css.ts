// src/renderer/components/layout/navbar/components/statusSummary/statusSummary.css.ts

import {
  createVar,
  keyframes,
  style,
  styleVariants,
  type StyleRule,
} from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/tokens.css";
import { getStatusTheme } from "@renderer/styles/tokens/statusTheme";
import type { JobStatus } from "@shared/types/operation/operationTypes";

const glowShadowVar = createVar();

const neonGlowPulse = keyframes({
  "0%, 100%": {
    opacity: 1,
    transform: "scale(1)",
  },
  "50%": {
    opacity: 0.35,
    transform: "scale(0.985)",
  },
});

const neonBorderPulse = keyframes({
  "0%, 100%": {
    boxShadow:
      "inset 0 0 8px currentColor, 0 0 6px currentColor, 0 0 14px currentColor",
  },
  "50%": {
    boxShadow:
      "inset 0 0 2px currentColor, 0 0 2px currentColor, 0 0 5px currentColor",
  },
});

export const container = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "clamp(4px, 0.8vw, 12px)",
  width: "100%",
  flex: 1,
  minWidth: 0,
  position: "relative",
  isolation: "isolate",
});

export const statusItem = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: tokens.space.xs,
  flex: "1 1 0",
  minWidth: 0,
  background: "none",
  border: "none",
  padding: 0,
  cursor: "pointer",
  position: "relative",
  isolation: "isolate",
});

export const statusItemProgress = style({
  cursor: "default",
});

export const statusItemActive = style({});

export const valueBadge = style({
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  height: "32px",
  paddingInline: "4px",
  borderRadius: tokens.radius.md,
  fontFamily: tokens.font.mono,
  fontSize: "clamp(0.75rem, 1.1vw, 1rem)",
  fontWeight: tokens.font.weight.bold,
  backgroundColor: tokens.color.bg.base,
  boxShadow: tokens.shadow.raised.low,
  border: "2px solid transparent",
  boxSizing: "border-box",
  whiteSpace: "nowrap",
  transition: `border-color ${tokens.transition.ease}, box-shadow ${tokens.transition.ease}`,

  "::before": {
    content: '""',
    position: "absolute",
    inset: "-2px",
    borderRadius: tokens.radius.md,
    boxShadow: glowShadowVar,
    opacity: 0,
    transition: `opacity ${tokens.transition.ease}`,
    pointerEvents: "none",
    willChange: "opacity, transform",
  },

  selectors: {
    [`${statusItem}:hover &::before`]: {
      opacity: 1,
    },
    [`${statusItemActive} &`]: {
      borderColor: "currentColor",
      animation: `${neonBorderPulse} 1.6s ease-in-out infinite`,
    },
    [`${statusItemActive} &::before`]: {
      opacity: 1,
      border: "2px solid currentColor",
      boxShadow: `${glowShadowVar}, 0 0 12px currentColor, 0 0 22px currentColor`,
      animation: `${neonGlowPulse} 1.6s ease-in-out infinite`,
    },
  },
});

export const label = style({
  width: "100%",
  textAlign: "center",
  fontSize: "clamp(0.625rem, 0.8vw, 0.75rem)",
  fontWeight: tokens.font.weight.bold,
  color: tokens.color.text.base,
  textTransform: "uppercase",
  letterSpacing: "0.03em",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  transition: `color ${tokens.transition.ease}`,
  selectors: {
    [`${statusItem}:hover &`]: {
      color: tokens.color.text.hover,
    },
    [`${statusItemActive} &`]: {
      color: tokens.color.text.hover,
      textShadow: "0 0 8px currentColor",
    },
  },
});

const createVariantStyle = (
  color: string,
  glow: string | undefined,
): StyleRule => ({
  color,
  vars: {
    [glowShadowVar]: glow
      ? `${tokens.shadow.raised.low}, ${glow}`
      : tokens.shadow.raised.low,
  },
});

const createStatusVariant = (status: JobStatus): StyleRule => {
  const theme = getStatusTheme(status);

  return createVariantStyle(theme.color, theme.glow);
};

const totalVariant = createVariantStyle(
  tokens.color.status.total,
  tokens.shadow.glow.total,
);

export const valueBadgeVariants = styleVariants({
  progress: totalVariant,
  total: totalVariant,

  success: createStatusVariant("success"),
  running: createStatusVariant("running"),
  ready: createStatusVariant("ready"),
  scheduled: createStatusVariant("scheduled"),
  needsAction: createStatusVariant("needsAction"),
  error: createStatusVariant("error"),
});