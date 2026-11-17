// Service page content synced from the public API (see scripts/sync-service-content.mjs).
// Static JSON per language; this module is the only place that reads it.
import extrasEn from "@/app/translations/English/serviceExtras.json";
import extrasKm from "@/app/translations/Khmer/serviceExtras.json";
import extrasZh from "@/app/translations/Chinese/serviceExtras.json";
import type { ActiveProduct } from "@/lib/price-cards";

export type ServiceStep = { id: string; title: string; description: string; image: string | null };
export type SectionLabel = { subtitle: string; title: string };

export type ServiceExtras = {
  categoryId: number | null;
  howItWorks: ServiceStep[];
  /** Active products with their active option prices (drives the "Start from" cards). */
  products: ActiveProduct[];
};

export type ServiceExtrasLabels = { howItWorks: SectionLabel };

type ExtrasFile = { labels: ServiceExtrasLabels; services: Record<string, ServiceExtras> };

const FILES: Record<string, ExtrasFile> = {
  en: extrasEn as ExtrasFile,
  km: extrasKm as ExtrasFile,
  zh: extrasZh as ExtrasFile,
};

export function getServiceExtras(lang: string, serviceId: number | string) {
  const file = FILES[lang] ?? FILES.en;
  return { labels: file.labels, extras: file.services[String(serviceId)] ?? null };
}
