import FooterSection from "../sections/FooterSection";

export default function SiteFooter() {
  // Render the updated FooterSection so layout uses the intended footer UI.
  // Hidden in in-app embed mode (?embed=true) via `embed-hide`; see app/[lang]/layout.tsx.
  return (
    <div className="embed-hide">
      <FooterSection />
    </div>
  );
}
