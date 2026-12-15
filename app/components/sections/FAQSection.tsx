"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useTranslate } from "@/app/hooks/useTranslate";
import { useLanguage } from "@/app/contexts/LanguageContext";
import LinkedText from "@/app/components/common/LinkedText";
import { trackFAQInteraction } from "@/lib/analytics";
import { SECTION_DESC, SECTION_EYEBROW, SECTION_TITLE } from "@/app/components/common/sectionText";

type FAQTranslationItem = {
  id?: string;
  question?: string;
  answer?: string;
};

type FAQTranslationCategory = {
  category?: string;
  items?: FAQTranslationItem[];
};

type FAQTranslation = {
  header?: { subtitle?: string; title?: string; description?: string };
  showMoreButton?: string;
  showLessButton?: string;
  faqs?: FAQTranslationCategory[];
};

const FAQSection: React.FC<{ titleAs?: "h1" | "h2" }> = ({
  titleAs: TitleTag = "h2",
}) => {
  const { getSection } = useTranslate();
  const { currentLanguageCode } = useLanguage();
  const [openFAQs, setOpenFAQs] = useState<number[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const faqData = getSection("faqSection") as FAQTranslation;

  const displayData = useMemo(() => {
    return {
      header: {
        subtitle: faqData?.header?.subtitle || "FAQ",
        title: faqData?.header?.title || "Frequently asked questions",
        description: faqData?.header?.description || "",
      },
      showMoreButton: faqData?.showMoreButton || "Show More",
      showLessButton: faqData?.showLessButton || "Show Less",
      faqs: Array.isArray(faqData?.faqs) ? faqData.faqs : [],
    };
  }, [faqData]);

  const faqs = displayData.faqs as FAQTranslationCategory[];
  const categories = faqs.map((f) => f?.category).filter(Boolean) as string[];

  useEffect(() => {
    if (categories.length > 0) {
      if (!activeCategory || !categories.includes(activeCategory)) {
        setActiveCategory(categories[0]);
        setOpenFAQs([]);
        setShowAll(false);
      }
    }
  }, [categories, activeCategory]);

  const currentCategory =
    activeCategory && categories.includes(activeCategory)
      ? activeCategory
      : categories[0];
  const faqsForActiveCategory =
    faqs.find((cat) => cat?.category === currentCategory)?.items || [];
  const visibleCount = showAll
    ? faqsForActiveCategory.length
    : Math.min(faqsForActiveCategory.length, 6);

  const toggleFAQ = (index: number) => {
    const wasOpen = openFAQs.includes(index);
    const faq = faqsForActiveCategory[index];

    setOpenFAQs((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );

    if (faq) {
      const action = wasOpen ? "collapse" : "expand";
      trackFAQInteraction(
        faq.id || `faq_${index}`,
        action,
        faq.question || "",
        activeCategory || ""
      );
    }
  };

  const toggleShowAll = () => {
    setShowAll((s) => !s);
    setOpenFAQs([]);
  };

  const handleCategoryClick = (category: string) => {
    const previousCategory = activeCategory;
    setActiveCategory(category);
    setOpenFAQs([]);
    setShowAll(false);

    if (previousCategory && previousCategory !== category) {
      trackFAQInteraction(
        `category_${category.replace(/\s+/g, "_").toLowerCase()}`,
        "category_change",
        `Changed from ${previousCategory} to ${category}`,
        category
      );
    }
  };

  return (
    <section className="w-full bg-white">
      <div className="max-w-360 mx-auto">
        <div className="text-center mb-20 md:mb-24">
          <div className="flex items-center justify-center mb-4">
            <span
              className={SECTION_EYEBROW}
            >
              {displayData.header.subtitle}
            </span>
          </div>
          <TitleTag className={SECTION_TITLE}>
            {displayData.header.title}
          </TitleTag>
          <div className="mx-auto mt-6 max-w-xl px-4">
            <span className={SECTION_DESC}>
              {displayData.header.description}
            </span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:justify-start md:gap-40">
          {categories.length > 0 ? (
            <>
              <div className="flex gap-2 md:flex-col md:min-w-62.5 mb-6 md:mb-0 overflow-x-auto scrollbar-hidden">
                {categories.map((category, index) => {
                  const isActive = activeCategory === category;
                  return (
                    <div
                      key={index}
                      onClick={() => handleCategoryClick(category)}
                      className={`cursor-pointer text-left px-3 py-2 text-[14px] md:text-[16px] lg:text-[18px] font-medium font-sans mr-3 md:mr-0 whitespace-nowrap md:whitespace-normal ${
                        isActive
                          ? "bg-gray-100 rounded-lg lg:bg-transparent text-[#1A1A1A]"
                          : "text-[#1A1A1A] hover:bg-gray-50 lg:hover:bg-transparent"
                      }`}
                      role="button"
                      tabIndex={0}
                    >
                      {isActive ? (
                        <span
                          className="hidden lg:inline"
                          style={{
                            background:
                              "linear-gradient(90deg,#1B4CFA,#102C90)",
                            WebkitBackgroundClip: "text",
                            color: "transparent",
                          }}
                        >
                          {category}
                        </span>
                      ) : null}
                      <span className={isActive ? "lg:hidden" : ""}>
                        {category}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex-1">
                {/* All categories stay in the HTML so search engines can read every answer. */}
                {faqs.map((group, groupIndex) => {
                  const isActivePanel = group?.category === currentCategory;
                  return (
                    <div key={groupIndex} className="flex flex-col gap-8" hidden={!isActivePanel}>
                      {(group?.items || []).map((faq: FAQTranslationItem, index: number) => {
                        const isOpen = isActivePanel && openFAQs.includes(index);
                        const isLast = index === visibleCount - 1;
                        return (
                          <div
                            key={faq?.id || index}
                            hidden={isActivePanel && index >= visibleCount}
                            // Padding only above a divider: the last item adds no extra section gap.
                            className={isLast ? "" : "pb-4 border-b border-gray-200"}
                          >
                            <h3 className="m-0 text-base font-normal">
                              <button
                                className="w-full flex items-center justify-between gap-4 text-left bg-transparent border-0 p-0 cursor-pointer"
                                onClick={() => toggleFAQ(index)}
                                aria-expanded={isOpen}
                              >
                                <span className="flex-1 text-[16px] md:text-[18px] font-medium text-[#1A1A1A] text-left font-sans">
                                  {faq?.question || ""}
                                </span>
                                <span
                                  className={`ml-3 text-[24px] font-bold bg-clip-text text-transparent bg-linear-to-r from-[#1B4CFA] to-[#102C90] transform transition-transform duration-300 ${
                                    isOpen ? "rotate-180" : "rotate-0"
                                  }`}
                                  aria-hidden
                                >
                                  {isOpen ? "\u2212" : "+"}
                                </span>
                              </button>
                            </h3>

                            <div
                              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                                isOpen
                                  ? "max-h-500 opacity-100 py-4"
                                  : "max-h-0 opacity-0 py-0"
                              }`}
                            >
                              <div className="text-[14px] md:text-[16px] font-medium text-gray-700 leading-[150%] font-sans">
                                <p>
                                  <LinkedText text={faq?.answer || ""} lang={currentLanguageCode} tabIndex={isOpen ? undefined : -1} />
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}

                {faqsForActiveCategory.length > 6 && (
                  <div className="flex justify-center mt-8">
                    <button
                      className="px-6 py-3 bg-linear-to-r from-[#1B4CFA] to-[#102C90] text-white text-base font-semibold rounded-md shadow-md hover:-translate-y-1 transition-transform"
                      onClick={toggleShowAll}
                    >
                      {showAll
                        ? displayData.showLessButton
                        : displayData.showMoreButton}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="py-8">
              <p>No FAQs found.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
