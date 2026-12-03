// src/renderer/components/layout/navbar/components/tantouButton/tantouButton.css.ts

import { style } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/tokens.css";
import {
  createBeforeGlowRule,
  focusRing,
} from "@renderer/styles/global/surfaces.css";
import { neonGlowButton } from "@renderer/components/ui/button/buttonBase.css";

export const button = style([
  neonGlowButton,
  focusRing,
  {
    flexDirection: "row",
    whiteSpace: "nowrap",
    width: "13rem",
    height: "3rem",
    padding: `0 ${tokens.space.lg}`,
    borderRadius: tokens.radius.full,
    fontFamily: tokens.font.base,
    fontSize: tokens.font.size.md,
    fontWeight: tokens.font.weight.bold,
    letterSpacing: "0.05em",
    lineHeight: 1.2,
    boxShadow: tokens.shadow.raised.md,

    "::before": createBeforeGlowRule(
      `${tokens.shadow.glow.cyan}, ${tokens.shadow.pressed.low}`,
      {
        borderRadius: tokens.radius.full,
        willChange: "opacity",
      },
    ),

    selectors: {
      "&:hover:not(:disabled)": {
        color: tokens.color.text.hover,
      },
    },
  },
]);