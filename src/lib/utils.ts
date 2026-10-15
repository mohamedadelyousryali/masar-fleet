import { createCn } from "cn/config";

// cn() = clsx + tailwind-merge, taught Masar's own utilities so the later class wins:
// - icon-* (color.css) sets the same CSS color as text-*.
// - icon-size-* (dimension.css) sets width and height, like size-*, w-* and h-*.
// - focus-ring / focus-ring-inset (dimension.css) are one group.
const ICON = ["default", "secondary", "tertiary", "disabled", "brand", "success", "warning", "danger", "info", "neutral"];
const ICON_SIZE = ["xs", "sm", "md", "lg", "xl"];
export const cn = createCn({
  extend: {
    classGroups: {
      "icon-color": [{ icon: ICON }],
      "icon-size": [{ "icon-size": ICON_SIZE }],
      "focus-ring": ["focus-ring", "focus-ring-inset"],
    },
    conflictingClassGroups: {
      "icon-color": ["text-color"],
      "text-color": ["icon-color"],
      "icon-size": ["size", "w", "h"],
      size: ["icon-size"],
      w: ["icon-size"],
      h: ["icon-size"],
    },
  },
});
