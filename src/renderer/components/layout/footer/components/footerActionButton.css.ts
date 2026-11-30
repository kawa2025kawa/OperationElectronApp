// src/renderer/components/layout/footer/components/footerActionButton.css.ts

import { style } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/semantic.contract";
import {
  createBeforeGlowRule,
  focusRing,
} from "@renderer/styles/global/surfaces.css";
import { neonGlowButton } from "@renderer/components/ui/button/buttonBase.css";

export const actionButton = style([
  neonGlowButton,
  focusRing,
  {
    width: "42px",
    height: "42px",
    borderRadius: tokens.radius.full,
    boxShadow: tokens.shadow.raised.md,

    "::before": createBeforeGlowRule(
      `${tokens.shadow.glow.cyan}, ${tokens.shadow.pressed.low}`,
      {
        borderRadius: tokens.radius.full,
        willChange: "opacity",
      },
    ),

    selectors: {
      "&[data-pressed]": {
        borderColor: tokens.color.border.accent,
      },
      "&[data-pressed]::before": {
        opacity: 1,
      },
    },
  },
]);

export const actionButtonText = style({
  position: "relative",
  zIndex: 1,
  fontSize: tokens.font.size.xs,
  fontWeight: tokens.font.weight.bold,
  color: tokens.color.text.base,

  selectors: {
    [`${actionButton}[data-pressed] &`]: {
      color: tokens.color.accent.base,
    },
  },
});