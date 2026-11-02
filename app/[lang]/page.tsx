import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import HeroSection from "../components/sections/HeroSection";
import SeenOnSection from "../components/sections/SeenOnSection";
import InstallSection from "../components/sections/InstallAppSection";
import FAQSection from "../components/sections/FAQSection";
import ServiceSection from "../components/sections/ServiceSection";
import AboutUsSection from "../components/sections/AboutUsSection";
import TestimonialSection from "../components/sections/TestimonialSection";
import CompareSection from "../components/sections/CompareSection";
import HowItWorkBlog from "../components/sections/HowItWorkBlog";
import HomeMedia from "../components/sections/homeMedia";
import Stats from "../components/sections/Stats";
// import Media from "../components/sections/mediaSection";

// Keyword-led title/description for search; the on-page slogan stays in the hero
const HOME_META: Record<string, { title: string; description: string }> = {
  en: {
    title: "Home & Office Cleaning Services in Phnom Penh",
    description:
      "New: Instant Cleaning from $15/hour in Phnom Penh. Also home, office, deep, AC and sofa cleaning. Vetted cleaners, easy booking in the bEasy app.",
  },
  km: {
    title: "សេវាសម្អាតផ្ទះ និងការិយាល័យ នៅភ្នំពេញ",
    description:
      "ថ្មី៖ សេវាសម្អាតរហ័ស ចាប់ពី $15/ម៉ោង នៅភ្នំពេញ។ ព្រមទាំងសម្អាតផ្ទះ ការិយាល័យ ស៊ីជម្រៅ និងម៉ាស៊ីនត្រជាក់។ តម្លៃច្បាស់លាស់ កក់ងាយតាម bEasy app។",
  },
  zh: {
    title: "金边家居与办公室清洁服务",
    description:
      "全新推出：金边即时清洁，每小时 $15 起。另有家居、办公室、深度、空调和沙发清洁。经过审核的清洁人员，通过 bEasy 应用程序轻松预订。",
  },
};

const HOME_KEYWORDS: Record<string, string[]> = {
  km: ["សម្អាតរហ័ស ភ្នំពេញ", "សម្អាតតាមម៉ោង", "សម្អាត $15 ក្នុងមួយម៉ោង"],
  zh: ["金边即时清洁", "金边按小时清洁", "金边家政服务", "柬埔寨清洁服务"],
  en: [
    "instant cleaning Phnom Penh",
    "hourly cleaning Phnom Penh",
    "cleaner $15 per hour Cambodia",
    "1 hour cleaning service",
  ],
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const home = HOME_META[lang] ?? HOME_META.en;
  return pageMetadata(lang, "", {
    ...home,
    keywords: HOME_KEYWORDS[lang] ?? HOME_KEYWORDS.en,
  });
}

export default function Home() {
  return (
    <div className="relative font-sans min-h-screen">
      {/* ...background image now handled in AboutUsSection... */}
      <main>
        {/* Full-width hero stays unchanged so it can span the viewport */}
        <section id="hero">
          <HeroSection />
        </section>
        <section id="seen-on">
          <SeenOnSection />
        </section>
        {/* The rest of the page is constrained to a centered container */}
        {/* <ContainWrapper>
          <section id="service">
            <ServiceSection />
          </section>
        </ContainWrapper> */}

        <div className="lg:max-w-360 lg:mx-auto px-6 sm:px-8 lg:px-16">
          <ServiceSection />
        </div>

        <div className="lg:max-w-360 lg:mx-auto px-6 sm:px-8 lg:px-16">
          <section id="stats">
            <Stats />
          </section>
        </div>

        <section id="why-us">
          <AboutUsSection />
        </section>

        <ContainWrapper>
          <section id="compare">
            <CompareSection />
          </section>
        </ContainWrapper>
        <ContainWrapper>
          <section id="blog">
            <HowItWorkBlog />
          </section>
        </ContainWrapper>
        {/* <ContainWrapper>
          <section id="testimonials">
            <TestimonialSection />
          </section>
        </ContainWrapper> */}
        <div className="bg-white">
          <div className="lg:max-w-360 lg:mx-auto px-6 sm:px-8 lg:px-16 pt-15 lg:pt-20">
            <TestimonialSection />
          </div>
        </div>

        <ContainWrapper>
          <section id="faq">
            <FAQSection />
          </section>
        </ContainWrapper>

        {/* Contact moved to dedicated page */}

        <ContainWrapper>
          <section id="media-section">
            <HomeMedia />
          </section>
        </ContainWrapper>

        {/* Parallax Image Section with max-width constraint */}
        <ContainWrapper>
          <section id="install">
            <InstallSection />
          </section>
        </ContainWrapper>
      </main>
    </div>
  );
}

const ContainWrapper = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="bg-white">
      <div className="lg:max-w-360 lg:mx-auto px-6 sm:px-8 lg:px-16 pt-30 lg:pt-40">
        {children}
      </div>
    </div>
  );
};
