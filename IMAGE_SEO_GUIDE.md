# Image SEO

Images reach Google Images through `sitemap.xml`; there is no separate image sitemap.

## How an image gets listed
- `app/sitemap.ts` attaches an image list to each page entry and skips any file missing from `public/`.
- `lib/page-images.ts` builds those lists: it scans the page's translation JSON for `/images/...` paths, plus a short list of paths hard-coded in components.
- Home, About Us, Contact, every service page and every published media article are covered. Icons, flags, footer icons and OG cards are excluded on purpose.

## Adding an image
1. Put it in `public/images/` with a descriptive file name (`ac-cleaning-phnom-penh.webp`), not `img1.webp`.
2. If it comes from a translation JSON, nothing else is needed for the sitemap.
3. If a component hard-codes the path, add it to `HOME_COMPONENT_IMAGES` or `ABOUT_COMPONENT_IMAGES` in `lib/page-images.ts`.
4. Give it a translated `alt` in en, km and zh that describes the picture (what, where, service). Decorative images get `alt=""`.
5. Use `<img>` or `next/image`. CSS `background-image` is not indexed by Google Images, so never use it for a photo you want found.

## Not used
Google ignores the old image-sitemap caption and title tags, so only the image URL is listed.

## Check
- Search Console: Sitemaps, submit `https://beasy.info/sitemap.xml`; then Pages, Images to see indexing.
- Rich Results Test on a service page: the `Service` schema lists all its images.
