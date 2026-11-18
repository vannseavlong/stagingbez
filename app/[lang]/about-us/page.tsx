"use client";

import AboutUsHero from "@/app/components/sections/AboutUsHero";
import AboutUsSection from "@/app/components/sections/AboutUsSection";
import AboutCommitmentSection from "@/app/components/sections/AboutCommitmentSection";
import AboutServicesSection from "@/app/components/sections/AboutServicesSection";
import CompareSection from "@/app/components/sections/CompareSection";
import FAQSection from "@/app/components/sections/FAQSection";
import HowItWorkBlog from "@/app/components/sections/HowItWorkBlog";
import InstallSection from "@/app/components/sections/InstallAppSection";
import OurStory from "@/app/components/sections/OurStorySection";
import TestimonialSection from "@/app/components/sections/TestimonialSection";
import { ABOUT_WHY_CHOOSE_ICONS, useAboutUsContent } from "@/app/hooks/useAboutUsContent";

export default function AboutUs() {
  const { content, lang } = useAboutUsContent();

  return (
    <div className="relative min-h-screen">
      {/* Background container with max-width */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full lg:max-w-360 h-full -z-10 px-16">
        {/* Mobile */}
        <div className="block md:hidden bg-[url('/images/about/Why_Us_mini.jpg')] bg-no-repeat bg-contain bg-center bg-fixed h-full w-full"></div>
        {/* Tablet */}
        <div className="hidden md:block lg:hidden bg-[url('/images/Why_Choose_us_tablet.png')] bg-no-repeat bg-contain bg-center bg-fixed h-full w-full"></div>
        {/* Desktop */}
        <div className="hidden lg:block bg-[url('/images/about/Why_Us.webp')] bg-no-repeat bg-center bg-contain bg-fixed h-full w-full"></div>
      </div>
      <main>
        {/* Full-width hero stays unchanged so it can span the viewport */}
        <section id="hero">
          <AboutUsHero
            backgroundMobile="/images/about/aboutHero.webp"
            backgroundTablet="/images/about/aboutHero.webp"
            backgroundDesktop="/images/about/aboutHero.webp"
            title={content.header.title}
            paragraphs={content.header.paragraphs}
            imageAlt={content.header.imageAlt}
          />
        </section>

        <ContainWrapper>
          <section id="our-story">
            <OurStory story={content.story} missionVision={content.missionVision} lang={lang} />
          </section>
        </ContainWrapper>

        <section id="why-us">
          <AboutUsSection content={content.whyChoose} icons={ABOUT_WHY_CHOOSE_ICONS} />
        </section>

        <ContainWrapper>
          <section id="compare">
            <CompareSection />
          </section>
        </ContainWrapper>
        <ContainWrapper>
          <section id="how-it-works">
            <HowItWorkBlog header={content.howItWorks.header} />
          </section>
        </ContainWrapper>
        <ContainWrapper>
          <section id="services">
            <AboutServicesSection content={content.services} lang={lang} />
          </section>
        </ContainWrapper>
        <ContainWrapper>
          <section id="commitment">
            <AboutCommitmentSection content={content.commitment} />
          </section>
        </ContainWrapper>
        <ContainWrapper>
          <section id="testimonials">
            <TestimonialSection />
          </section>
        </ContainWrapper>
        <ContainWrapper>
          <section id="faq">
            <FAQSection />
          </section>
        </ContainWrapper>
        <ContainWrapper>
          <section id="install">
            <InstallSection header={content.install.header} />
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
