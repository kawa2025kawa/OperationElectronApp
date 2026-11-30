// src/renderer/components/ui/emptyState/emptyState.css.ts

import { keyframes, style } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/semantic.contract";
import { neonGlowButton } from "../button/buttonBase.css";

const fadeIn = keyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
});

export const emptyWrapper = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  height: "100%",
  padding: tokens.space.xl,
  boxSizing: "border-box",
  animation: `${fadeIn} 0.2s ease-out`,
});

export const emptyText = style({
  fontSize: "80px",
  fontWeight: tokens.font.weight.bold,
  color: tokens.color.text.base,
  marginBottom: tokens.space.md,
});

export const messageText = style({
  fontSize: tokens.font.size.sm,
  fontWeight: tokens.font.weight.bold,
  color: tokens.color.status.error,
  marginBottom: tokens.space.lg,
  textAlign: "center",
});

export const retryButton = style([
  neonGlowButton,
  {
    padding: `${tokens.space.sm} ${tokens.space.xl}`,
    borderRadius: tokens.radius.md,
    fontWeight: tokens.font.weight.bold,
    fontSize: tokens.font.size.sm,
    boxShadow: tokens.shadow.raised.low,
  },
]);