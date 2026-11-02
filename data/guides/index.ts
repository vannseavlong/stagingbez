import type { Guide, GuideContent } from "./types";
import cleaningCost from "./cleaning-cost";
import instantVsDeep from "./instant-vs-deep";
import deepCleanFrequency from "./deep-clean-frequency";
import guestReady from "./guest-ready";
import sofaCleaningCost from "./sofa-cleaning-cost";
import mattressCleaningFrequency from "./mattress-cleaning-frequency";
import acCleaningFrequency from "./ac-cleaning-frequency";
import washingMachineSmell from "./washing-machine-smell";
import postRenovationCleaning from "./post-renovation-cleaning";
import moveInChecklist from "./move-in-checklist";
import weeklyRoutine from "./weekly-routine";
import officeChecklist from "./office-checklist";

// Keyed by the article id in app/translations/*/media.json.
// To add a guide: create a file here, register it below, then add the matching
// entry (type: "guide", title, date, sortDate, image, body) to each media.json
// and lock its slug in lib/media.ts. Entries marked `draft: true` stay hidden until released manually.
const GUIDES: Record<number, Guide> = {
  10: cleaningCost,
  11: instantVsDeep,
  12: deepCleanFrequency,
  13: guestReady,
  14: sofaCleaningCost,
  15: mattressCleaningFrequency,
  16: acCleaningFrequency,
  17: washingMachineSmell,
  18: postRenovationCleaning,
  19: moveInChecklist,
  20: weeklyRoutine,
  21: officeChecklist,
};

export function getGuide(id: number | undefined, lang: string): GuideContent | undefined {
  if (id === undefined) return undefined;
  const guide = GUIDES[Number(id)];
  if (!guide) return undefined;
  return guide[lang === "km" || lang === "zh" ? lang : "en"];
}
