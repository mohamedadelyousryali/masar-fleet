import { createCn } from "cn/config";

// cn() = clsx + tailwind-merge. Taught one Masar utility: icon-* (color.css)
// sets the same CSS color as text-*, so the later of the two wins.
const ICON = ["default", "secondary", "tertiary", "disabled", "brand", "success", "warning", "danger", "info", "neutral"];
export const cn = createCn({
  extend: {
    classGroups: { "icon-color": [{ icon: ICON }] },
    conflictingClassGroups: { "icon-color": ["text-color"], "text-color": ["icon-color"] },
  },
});
