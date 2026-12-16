import en from "@/app/translations/English/bookingPolicy.json";
import km from "@/app/translations/Khmer/bookingPolicy.json";
import zh from "@/app/translations/Chinese/bookingPolicy.json";
import { POLICY_PATH } from "@/lib/linked-text";

export { POLICY_PATH };

export type CellKind = "free" | "conditional" | "fee" | "unavailable";
export type PolicyCell = { kind: CellKind; text: string };
export type PolicyRow = { when: string; reschedule: PolicyCell; cancel: PolicyCell };

export type BookingPolicyContent = {
  meta: { title: string; description: string };
  header: { subtitle: string; title: string; intro: string };
  checkout: { title: string; body: string };
  table: {
    title: string;
    columns: { when: string; reschedule: string; cancel: string };
    rows: PolicyRow[];
    notes: string[];
  };
  example: { title: string; body: string };
  sections: PolicyNode[];
};

export type PolicyNode = {
  id: string;
  title: string;
  paragraphs?: string[];
  table?: { columns: [string, string]; rows: { label: string; text: string }[] };
  items?: { label: string; text: string }[];
  children?: PolicyNode[];
};

const CONTENT: Record<string, BookingPolicyContent> = {
  en: en as BookingPolicyContent,
  km: km as BookingPolicyContent,
  zh: zh as BookingPolicyContent,
};

export function getBookingPolicy(lang: string): BookingPolicyContent {
  return CONTENT[lang] ?? CONTENT.en;
}
