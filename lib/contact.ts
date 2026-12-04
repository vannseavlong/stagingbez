// One source for the public phone number and opening hours.
// Used by the footer and the LocalBusiness JSON-LD so they never drift apart.
// The contact page text (contactSection.json) is translatable copy and is kept in step by hand.
export const CONTACT_PHONE_E164 = "+85523922220";
export const CONTACT_PHONE_DISPLAY = "+855 23 922 220";
export const CONTACT_PHONE_HREF = `tel:${CONTACT_PHONE_E164}`;
// schema.org openingHours; the footer shows the translated text from footerSection.json "hours".
export const OPENING_HOURS_SCHEMA = "Mo-Su 08:00-18:00";
