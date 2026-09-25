import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import serviceEn from "@/app/translations/English/serviceSection.json";
import serviceKm from "@/app/translations/Khmer/serviceSection.json";
import serviceZh from "@/app/translations/Chinese/serviceSection.json";
import aboutEn from "@/app/translations/English/aboutUs.json";
import aboutKm from "@/app/translations/Khmer/aboutUs.json";
import aboutZh from "@/app/translations/Chinese/aboutUs.json";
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const service = { en: serviceEn, km: serviceKm, zh: serviceZh }[lang] ?? serviceEn;
  const about = { en: aboutEn, km: aboutKm, zh: aboutZh }[lang] ?? aboutEn;
  return pageMetadata(lang, "", {
    title: service.header.title,
    description: about.header.description,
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
