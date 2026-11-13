// "Start from" price cards on the service pages: which API product (or option) each card stands for,
// and the rule that shows a card only while that product/option is active in the app.
// No imports, so it can be tested with plain `node --test`.

export type CardRef = { productId: number; optionId?: number };
export type ActiveProduct = { id: number; from: number | null; options: { id: number; price: number }[] };
export type PriceCard = { key?: string; price?: string; [field: string]: unknown };

// Landing service id -> card key (from serviceDetail.json) -> API product / option.
// Cards not listed here (Office "Recurring", all of Instant) have no API product and stay as written.
export const CARD_PRODUCTS: Record<number, Record<string, CardRef>> = {
  2: { Villa: { productId: 39 }, Flat: { productId: 38 }, Condo: { productId: 37 } },
  3: { General: { productId: 40 }, Deep: { productId: 41 } },
  4: { Sofa: { productId: 20 }, Rug: { productId: 43 }, Mattress: { productId: 42 } },
  6: { TopLoad: { productId: 204, optionId: 162 }, FrontLoad: { productId: 204, optionId: 163 } },
  7: { Villa: { productId: 201 }, Flat: { productId: 200 }, Condo: { productId: 199 }, Office: { productId: 202 } },
  8: { AC: { productId: 49 } },
  10: { Fridge: { productId: 211 } },
};

/**
 * Returns the cards to show, with API prices.
 * - Card mapped to a product/option that is not active: hidden.
 * - Card mapped and active: price replaced by the lowest active price ("$n").
 * - Card not mapped, or no API data for the service (activeProducts null): unchanged.
 */
export function resolvePriceCards<T extends PriceCard>(
  serviceId: number,
  cards: T[],
  activeProducts: ActiveProduct[] | null,
): T[] {
  const refs = CARD_PRODUCTS[serviceId];
  if (!refs || !activeProducts) return cards;

  return cards.flatMap((card) => {
    const ref = card.key ? refs[card.key] : undefined;
    if (!ref) return [card];
    const product = activeProducts.find((p) => p.id === ref.productId);
    const price = ref.optionId === undefined
      ? product?.from ?? null
      : product?.options.find((o) => o.id === ref.optionId)?.price ?? null;
    return price === null ? [] : [{ ...card, price: `$${price}` }];
  });
}
