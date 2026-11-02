// Service <-> guide internal-link clusters. Ids only; hrefs come from serviceHref/mediaHref
// so slugs stay in one place. Retired services (no slug) are skipped by the component.
export const SERVICE_GUIDES: Record<number, number[]> = {
  2: [12, 11, 10, 19],
  3: [21, 10],
  4: [14, 15, 4],
  6: [17],
  7: [18, 19],
  8: [16],
  9: [11, 13, 20, 10],
};

export function guidesForService(serviceId: number): number[] {
  return SERVICE_GUIDES[serviceId] ?? [];
}

const GUIDE_SERVICES: Record<number, number[]> = {};
for (const [serviceId, guideIds] of Object.entries(SERVICE_GUIDES)) {
  for (const g of guideIds) (GUIDE_SERVICES[g] ??= []).push(Number(serviceId));
}

export function servicesForGuide(articleId: number): number[] {
  return GUIDE_SERVICES[articleId] ?? [];
}
