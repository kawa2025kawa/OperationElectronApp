// src/renderer/features/spreadSheet/components/modal/scheduleModalContent.css.ts

import { style, styleVariants } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/tokens.css";
import {
  interactiveGlowCard,
  textEllipsis,
} from "@renderer/styles/global/surfaces.css";

export const contentContainer = style({
  display: "flex",
  flexDirection: "column",
  width: "100%",
  height: "100%",
  minHeight: 0,
  minWidth: 0,
  overflowY: "auto",
  overflowX: "hidden",
  gap: tokens.space.sm,
  padding: "4px",
  boxSizing: "border-box",
  color: tokens.color.text.base,
  fontSize: tokens.font.fluid.md,
  isolation: "isolate",
});

export const profileCard = style({
  display: "flex",
  alignItems: "stretch",
  justifyContent: "space-between",
  gap: tokens.space.md,
  padding: tokens.space.sm,
  backgroundColor: tokens.color.bg.base,
  borderRadius: tokens.radius.lg,
  boxShadow: tokens.shadow.raised.md,
  boxSizing: "border-box",
  flexShrink: 0,
  minWidth: 0,
  color: tokens.color.text.base,

  "@media": {
    "screen and (max-width: 820px)": {
      flexDirection: "column",
      alignItems: "stretch",
    },
  },
});

export const scheduleButton = style({
  flexDirection: "column",
  gap: "2px",
  height: "auto",
  minHeight: 0,
  alignSelf: "stretch",
  padding: `6px ${tokens.space.lg}`,
  borderRadius: tokens.radius.md,
  lineHeight: 1.15,
});

export const googleBrandRow = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: tokens.font.size.lg,
  fontWeight: tokens.font.weight.bold,
  letterSpacing: "0.02em",
});

export const googleChar = styleVariants({
  blue: { color: "#4285F4" },
  red: { color: "#EA4335" },
  yellow: { color: "#FBBC05" },
  green: { color: "#34A853" },
});

export const scheduleSubLabel = style({
  fontSize: tokens.font.fluid.md,
  fontWeight: tokens.font.weight.bold,
  letterSpacing: "0.03em",
});

export const profileGrid = style({
  display: "grid",
  gridTemplateColumns: "minmax(110px, 1fr) 1.5fr 1fr",
  gridTemplateRows: "repeat(2, auto)",
  gap: tokens.space.xs,
  flex: 1,
  minWidth: 0,

  "@media": {
    "screen and (max-width: 640px)": {
      gridTemplateColumns: "1fr",
      gridTemplateRows: "auto",
    },
  },
});

export const profilePositionBox = style([
  interactiveGlowCard,
  {
    gridRow: "span 2",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "2px",
    padding: `${tokens.space.xs} ${tokens.space.sm}`,
    borderRadius: tokens.radius.md,
    boxShadow: tokens.shadow.pressed.md,
    color: tokens.color.text.base,
    minWidth: 0,
    overflow: "hidden",
    selectors: {
      "&:hover": {
        color: tokens.color.text.hover,
      },
    },

    "@media": {
      "screen and (max-width: 640px)": {
        gridRow: "span 1",
        flexDirection: "row",
        justifyContent: "flex-start",
        gap: tokens.space.xs,
      },
    },
  },
]);

export const profilePositionLabel = style({
  position: "relative",
  zIndex: 1,
  fontSize: tokens.font.size.xs,
  fontWeight: tokens.font.weight.medium,
  color: "inherit",
  opacity: 0.75,
  whiteSpace: "nowrap",
});

export const profilePositionValue = style([
  textEllipsis,
  {
    position: "relative",
    zIndex: 1,
    fontSize: tokens.font.fluid.md,
    fontWeight: tokens.font.weight.bold,
    color: "inherit",
    maxWidth: "100%",
  },
]);

export const profileItem = style([
  interactiveGlowCard,
  {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: tokens.space.xs,
    padding: `${tokens.space.xs} ${tokens.space.sm}`,
    color: tokens.color.text.base,
    fontSize: tokens.font.fluid.md,
    fontWeight: tokens.font.weight.bold,
    whiteSpace: "nowrap",
    minWidth: 0,
    overflow: "hidden",
    selectors: {
      "&:hover": {
        color: tokens.color.text.hover,
      },
    },
  },
]);

export const profileLabel = style({
  position: "relative",
  zIndex: 1,
  fontWeight: tokens.font.weight.medium,
  color: "inherit",
  whiteSpace: "nowrap",
  flexShrink: 0,
});

export const profileText = style([
  textEllipsis,
  {
    position: "relative",
    zIndex: 1,
    color: "inherit",
    minWidth: 0,
  },
]);

export const tableGrid = style([
  interactiveGlowCard,
  {
    display: "grid",
    flex: 1,
    minHeight: "120px",
    minWidth: 0,
    gridTemplateColumns: "minmax(72px, 1.2fr) minmax(52px, 1fr) 2.5fr 3.5fr",
    gridTemplateRows: "repeat(3, minmax(28px, 1fr))",
    padding: tokens.space.sm,
    borderRadius: tokens.radius.lg,
    boxShadow: tokens.shadow.raised.md,
    boxSizing: "border-box",
    overflow: "hidden",
  },
]);

const baseCell = style({
  position: "relative",
  zIndex: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "2px 4px",
  backgroundColor: tokens.color.bg.base,
  borderRadius: tokens.radius.sm,
  boxSizing: "border-box",
  fontSize: tokens.font.fluid.md,
  fontWeight: tokens.font.weight.bold,
  minWidth: 0,
  overflow: "hidden",
});

export const label = style({
  fontSize: tokens.font.fluid.md,
  fontWeight: tokens.font.weight.medium,
  color: "inherit",
  opacity: 0.8,
  whiteSpace: "nowrap",
});

export const value = style([
  textEllipsis,
  {
    fontSize: tokens.font.fluid.md,
    fontWeight: tokens.font.weight.bold,
    color: "inherit",
  },
]);

export const cell = styleVariants({
  date: [
    baseCell,
    {
      gridRow: "span 3",
      flexDirection: "column",
      gap: "2px",
      borderRadius: tokens.radius.md,
      boxShadow: tokens.shadow.pressed.md,
    },
  ],
  header: [
    baseCell,
    {
      color: tokens.color.text.hover,
      boxShadow: "none",
      borderRadius: 0,
    },
  ],
  section: [
    baseCell,
    {
      color: tokens.color.accent.base,
      boxShadow: tokens.shadow.pressed.low,
    },
  ],
  data: [
    baseCell,
    {
      color: "inherit",
      wordBreak: "break-all",
      boxShadow: tokens.shadow.pressed.low,
    },
  ],
});