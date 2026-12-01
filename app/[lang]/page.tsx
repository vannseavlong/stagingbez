import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { pageMetadata } from "@/lib/seo";
import HeroSection from "../components/sections/HeroSection";
import SeenOnSection from "../components/sections/SeenOnSection";
const InstallSection = dynamic(() => import("../components/sections/InstallAppSection"));
const FAQSection = dynamic(() => import("../components/sections/FAQSection"));
import ServiceSection from "../components/sections/ServiceSection";
import AboutUsSection from "../components/sections/AboutUsSection";
const TestimonialSection = dynamic(() => import("../components/sections/TestimonialSection"));
const CompareSection = dynamic(() => import("../components/sections/CompareSection"));
const HowItWorkBlog = dynamic(() => import("../components/sections/HowItWorkBlog"));
const HomeMedia = dynamic(() => import("../components/sections/homeMedia"));
import Stats from "../components/sections/Stats";
// import Media from "../components/sections/mediaSection";

// Keyword-led title/description for search; the on-page slogan stays in the hero
const HOME_META: Record<string, { title: string; description: string }> = {
  en: {
    title: "Home & Office Cleaning in Phnom Penh",
    description:
      "Book home and office cleaning in Phnom Penh in the bEasy app. Instant from $15 per hour, office from $38, plus deep, AC, washing machine and fridge cleaning.",
  },
  km: {
    title: "សេវាសម្អាតផ្ទះ និងការិយាល័យ នៅភ្នំពេញ",
    description:
      "កក់សេវាសម្អាតផ្ទះ និងការិយាល័យនៅភ្នំពេញតាម bEasy App៖ សម្អាតរហ័សចាប់ពី $15 ក្នុងមួយម៉ោង ការិយាល័យចាប់ពី $38 ម៉ាស៊ីនត្រជាក់ ម៉ាស៊ីនបោកគក់ និងទូទឹកកក។",
  },
  zh: {
    title: "金边家居与办公室清洁服务",
    description:
      "通过 bEasy 应用预订金边家居与办公室清洁：即时清洁每小时 $15 起，另有深度清洁、办公室清洁 $38 起、空调、洗衣机、冰箱、布艺家具及装修后清洁。",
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
