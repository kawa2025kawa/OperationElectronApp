// src/renderer/features/spreadSheet/shop/modal/shopModalContent.css.ts

import { style } from "@vanilla-extract/css";
import { tokens } from "@renderer/styles/tokens/semantic.contract";

import {
  interactiveGlowCard,
  textEllipsis,
} from "@renderer/styles/global/surfaces.css";

const BADGE_WIDTH = "60px";

const flexColumn = {
  display: "flex",
  flexDirection: "column" as const,
};

const elevatedLayer = {
  position: "relative" as const,
  zIndex: 1,
};

const rowBase = {
  display: "flex",
  alignItems: "center",
  gap: "clamp(8px, 1.2vw, 16px)",
  padding: "10px clamp(10px, 1.5vw, 16px)",
  minWidth: 0,
};

const gridBase = {
  display: "grid",
  gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
  flex: 1,
  minWidth: 0,
  gap: "clamp(6px, 1vw, 16px)",
  alignItems: "center",
};

export const trTabWrapper = style({
  ...flexColumn,
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  gap: tokens.space.sm,
  overflow: "hidden",
});

export const terminalSection = style({
  ...flexColumn,
  gap: "6px",
  width: "100%",
  minWidth: 0,
});

export const trTerminalSection = style([
  terminalSection,
  {
    flex: 1,
    minHeight: 0,
    gap: tokens.space.xs,
    overflow: "hidden",
  },
]);

export const trRowsScrollArea = style({
  ...flexColumn,
  flex: 1,
  minHeight: 0,
  minWidth: 0,
  gap: tokens.space.sm,
  overflowY: "auto",
  overflowX: "hidden",
  padding: `${tokens.space.xs} ${tokens.space.sm} ${tokens.space.sm} ${tokens.space.xs}`,
  scrollbarGutter: "stable",
});

export const terminalHeaderRow = style({
  ...rowBase,
  flexShrink: 0,
  margin: `${tokens.space.xs} ${tokens.space.sm} ${tokens.space.xs} ${tokens.space.xs}`,
  padding: "10px clamp(10px, 1.5vw, 16px)",
  backgroundColor: tokens.color.bg.base,
  borderRadius: tokens.radius.md,
  boxShadow: tokens.shadow.raised.high,
  borderTop: `1px solid ${tokens.color.border.highlight}`,
  borderLeft: `1px solid ${tokens.color.border.default}`,
  borderRight: `1px solid ${tokens.color.border.subtle}`,
  borderBottom: `1px solid ${tokens.color.border.subtle}`,
  boxSizing: "border-box",
  fontSize: tokens.font.fluid.md,
  fontWeight: tokens.font.weight.bold,
  color: tokens.color.text.base,
});

export const terminalHeaderBadge = style({
  width: BADGE_WIDTH,
  flexShrink: 0,
  textAlign: "center",

  "@media": {
    "screen and (max-width: 720px)": {
      width: "44px",
    },
  },
});

export const terminalHeaderGrid = style(gridBase);

export const terminalRow = style([
  interactiveGlowCard,
  rowBase,
  {
    flexShrink: 0,
    fontSize: tokens.font.fluid.md,
  },
]);

export const terminalBadge = style({
  ...elevatedLayer,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: BADGE_WIDTH,
  height: "36px",
  flexShrink: 0,
  backgroundColor: tokens.color.bg.base,
  borderRadius: tokens.radius.sm,
  boxShadow: tokens.shadow.pressed.md,
  fontWeight: tokens.font.weight.bold,
  letterSpacing: "0.5px",

  "@media": {
    "screen and (max-width: 720px)": {
      width: "44px",
      fontSize: tokens.font.size.xs,
    },
  },
});

export const nonTrBadge = style([
  terminalBadge,
  {
    width: "clamp(104px, 16vw, 160px)",
    justifyContent: "flex-start",
    paddingLeft: "clamp(10px, 1.2vw, 16px)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
]);

export const flexCell = style({
  ...elevatedLayer,
  ...flexColumn,
  justifyContent: "center",
  minWidth: 0,
  flex: 1,
});

export const terminalGrid = style({
  ...gridBase,
  ...elevatedLayer,
});

export const cellValue = style([
  textEllipsis,
  {
    fontWeight: tokens.font.weight.bold,
  },
]);

export const buttonContainer = style({
  display: "flex",
  alignItems: "center",
  flexWrap: "nowrap",
  flexShrink: 0,
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  gap: "clamp(4px, 0.8vw, 8px)",
  padding: `${tokens.space.xs} ${tokens.space.sm} ${tokens.space.sm} ${tokens.space.xs}`,

  "@media": {
    "screen and (max-width: 780px)": {
      flexWrap: "wrap",
    },
  },
});

export const timeRecorderButton = style({
  flex: "1 1 0",
  minWidth: 0,
  paddingLeft: tokens.space.xs,
  paddingRight: tokens.space.xs,
  fontSize: tokens.font.fluid.md,
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",

  "@media": {
    "screen and (max-width: 780px)": {
      flex: "1 1 calc(25% - 8px)",
    },
  },
});