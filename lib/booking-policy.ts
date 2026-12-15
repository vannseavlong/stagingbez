import en from "@/app/translations/English/bookingPolicy.json";
import km from "@/app/translations/Khmer/bookingPolicy.json";
import zh from "@/app/translations/Chinese/bookingPolicy.json";
import { TELEGRAM_SUPPORT_URL } from "@/lib/constants";
import { POLICY_PATH } from "@/lib/linked-text";

export { POLICY_PATH };

export type CellKind = "free" | "conditional" | "fee" | "unavailable";
export type PolicyCell = { kind: CellKind; text: string };
export type PolicyRow = { when: string; reschedule: PolicyCell; cancel: PolicyCell };

export type BookingPolicyContent = {
  meta: { title: string; description: string };
  header: { subtitle: string; title: string; intro: string };
  table: {
    title: string;
    columns: { when: string; reschedule: string; cancel: string };
    rows: PolicyRow[];
    notes: string[];
  };
  example: { title: string; body: string };
  sections: { id: string; title: string; items: string[] }[];
  help: { title: string; body: string };
};

const CONTENT: Record<string, BookingPolicyContent> = {
  en: en as BookingPolicyContent,
  km: km as BookingPolicyContent,
  zh: zh as BookingPolicyContent,
};

export function getBookingPolicy(lang: string): BookingPolicyContent {
  return CONTENT[lang] ?? CONTENT.en;
}

// The help line holds {support}; it becomes a link to the support chat.
export function supportLine(body: string): string {
  const label = TELEGRAM_SUPPORT_URL.replace("https://", "");
  return body.replace("{support}", `[${label}](${TELEGRAM_SUPPORT_URL})`);
}
