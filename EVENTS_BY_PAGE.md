# Firebase Events by Page (web-v2)

Checked against the code on 16 Nov 2026. `EVENTS.md` is the event catalogue; this file shows where each event fires.

All events go through `trackEvent()` in `lib/analytics.ts`, which adds the `web-v2:` prefix (for example `page_view` is sent as `web-v2:page_view`).

## Params on every event

The wrapper adds these to every event. If an event passes a param with the same name, the event's value wins.

| Param | Value |
|---|---|
| `utm_source` | From the URL, saved in localStorage `__beasy_utm`; `null` if never seen |
| `utm_medium` | Same as above |
| `utm_campaign` | Same as above |
| `referrer` | `document.referrer`, or `null` |
| `is_direct` | `true` when there is no referrer |

The UTMs are overwritten by any later visit that has UTMs in its URL.

---

## All `/{lang}/…` pages (from the shared layout)

`app/[lang]/layout.tsx` renders the nav, the Telegram widget, the analytics provider and the footer, so the events below fire on **every** localized page (home, services, about us, contact, FAQ, media, privacy policy, terms, install).

### Page load
| Event | Params | When |
|---|---|---|
| `page_view` | `path`, `language` | When the page path, language or query string changes |

### Top nav (desktop and mobile menu)
| Event | Params | When |
|---|---|---|
| `language_change` | `from`, `to` | User picks a language in the dropdown |
| `contact_click` | `source` = `nav`, `path` | Contact Us button clicked |
| `contact_navigate` | `target` = `/{lang}/contact` | After going to the contact page |
| `contact_navigate_fail` | `target`, `error` | Going to the contact page failed |
| `download_click` | `platform` = `android` / `ios` / `mac` / `desktop`, `href` | Download App button clicked |

### Floating Telegram widget
Shows after 5 seconds or after 20% scroll. It hides itself after 10 seconds, except while the contact section is on screen.

| Event | Params | When |
|---|---|---|
| `telegram_click` | `source` = `floating_widget`, `href` | Widget clicked |
| `telegram_close` | `source` = `floating_widget` | User closes the widget |
| `telegram_auto_hide` | `source` = `floating_widget` | Widget hides itself after 10 seconds |

### Footer
| Event | Params | When |
|---|---|---|
| `footer_media_click` | `platform` = `Telegram` / `Facebook` / `TikTok` / `Instagram` / `YouTube` / `RedNote`, `href` | Social icon clicked |

---

## Page-specific events

Only events that this page adds on top of the shared layout events above.

### Home: `/{lang}`
`app/[lang]/page.tsx`

| Event | Params | When |
|---|---|---|
| `service_card_click` | `title` | Service card clicked (ServiceSection) |
| `video_play` | `video_index`, `video_id`, `title` | Testimonial video played |
| `video_close` | `video_index`, `video_id`, `title` | Testimonial video closed |

### Service detail: `/{lang}/services/[slug]`
`app/[lang]/services/[slug]/page.tsx`

| Event | Params | When |
|---|---|---|
| `download_click` | `platform`, `href` | Download App button in the page banner (same event as in the nav, no extra param to tell them apart) |

### About us: `/{lang}/about-us`
| Event | Params | When |
|---|---|---|
| `video_play` | `video_index`, `video_id`, `title` | Testimonial video played |
| `video_close` | `video_index`, `video_id`, `title` | Testimonial video closed |

### Media article (guide): `/{lang}/media/[slug]`
| Event | Params | When |
|---|---|---|
| `guide_cta_click` | `article_id`, `service_id`, `href` | Booking button at the end of the article |

### Contact: `/{lang}/contact`
No page-specific events. Because the contact section is on screen, the Telegram widget stays visible here and does not send `telegram_auto_hide`.

### FAQ: `/{lang}/faq`
No page-specific events. FAQ open/close calls `trackFAQInteraction()`, but that function only logs to the console in dev and **sends nothing to Firebase**.

### Media list: `/{lang}/media-page`
No page-specific events.

### Privacy policy, Terms, Install
`/{lang}/privacy-policy`, `/{lang}/term-of-condition`, `/{lang}/install`: no page-specific events.

---

## Pages with no tracking at all

`/purchase-coupon` and `/direct-sale-payment` (in `app/(payments)/`) are outside the `[lang]` layout, so they send **no Firebase events**, not even `page_view`.

---

## Gaps found

- `section_view` (`section`) is in `EVENTS.md`, but no component uses `useSectionView`, so it never fires.
- `EVENTS.md` is missing `telegram_auto_hide`, the `error` param on `contact_navigate_fail`, YouTube/RedNote footer platforms, and the `mac`/`desktop` download platforms.
- `download_click` has no `source` param, so nav clicks and service page banner clicks can't be told apart.
- GA4 event names should use only letters, numbers and `_`. The `web-v2:` prefix contains `-` and `:`, which GA4 may reject or rename. Check GA4 DebugView or the BigQuery export.
