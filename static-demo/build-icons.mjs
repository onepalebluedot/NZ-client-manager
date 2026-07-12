import { writeFileSync } from "node:fs";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as icons from "lucide-react";

const names = [
  "ArrowLeft", "ArrowRight", "ArrowUpRight", "BookOpen", "BriefcaseBusiness",
  "CalendarClock", "CalendarDays", "Check", "CheckCircle2", "ChevronRight",
  "CircleAlert", "ClipboardList", "Clock3", "GraduationCap", "LayoutDashboard",
  "LogOut", "MessageSquareText", "Pencil", "Plus", "Search", "Shapes", "SlidersHorizontal",
  "Target", "Trash2", "Undo2", "UserPlus", "UserRound", "UserRoundCog", "UsersRound", "UserX", "X"
];

const rendered = Object.fromEntries(names.map((name) => {
  const Icon = icons[name];
  return [name, renderToStaticMarkup(React.createElement(Icon, { size: 24, "aria-hidden": "true" }))];
}));

writeFileSync(new URL("./icons.js", import.meta.url), `window.NZ_ICONS = ${JSON.stringify(rendered, null, 2)};\n`);
