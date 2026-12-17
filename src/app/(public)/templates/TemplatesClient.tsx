"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { Sparkles, CheckCircle2, Rocket, ShieldCheck, Zap, Clock } from "lucide-react";
import { HeroBannerCarousel } from "@/components/common/HeroBannerCarousel";
import { TEMPLATES_HERO_SLIDES } from "@/data/hero-banners";
import { ITemplateProductClient } from "@/types/template";
import TemplateCard from "@/components/templates/TemplateCard";
import TemplatesNavbar from "@/components/templates/TemplatesNavbar";
import { CATEGORY_MAP } from "@/utils/templateShowcase";
import {
  getTemplateId,
  extractTargetIdNumber,
  TEMPLATE_STATIC_IDS,
} from "@/utils/templateIds";
import { formatPrice } from "@/utils/templatePrice";

interface TemplatesClientProps {
  templates?: ITemplateProductClient[];
}

export function TemplatesClient({ templates = [] }: TemplatesClientProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);

  const totalCount = templates.length || 105;
  const perTemplateUSD = totalCount > 0 ? Math.max(1, Math.round(149 / totalCount)) : 1;
  const formattedPerTemplate = formatPrice(perTemplateUSD, "USD");

  const handleCategoryChange = (newCat: string) => {
    setActiveCategory(newCat);
    if (gridRef.current) {
      gridRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Filter by sub-category
  const categoryTemplates = useMemo(() => {
    if (activeCategory === "all") {
      return templates;
    }
    return templates.filter((p) => {
      if (p.subCategory === activeCategory) return true;
      const sub = (p.subCategory || "").toLowerCase().trim();
      return CATEGORY_MAP[sub] === activeCategory;
    });
  }, [activeCategory, templates]);

  // Super-smart search query (ID: 15, id-107, #15, Bengali numerals, keyword, stack)
  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) {
      return categoryTemplates;
    }

    const q = searchQuery.toLowerCase().trim();
    const targetIdNum = extractTargetIdNumber(searchQuery);

    const list = categoryTemplates.filter((p) => {
      const demoNumericId = p.slug ? TEMPLATE_STATIC_IDS[p.slug] : undefined;
      const idMatch = targetIdNum !== null && demoNumericId === targetIdNum;

      const titleMatch = (p.title || "").toLowerCase().includes(q);
      const descMatch = (p.description || "").toLowerCase().includes(q);
      const slugMatch = (p.slug || "").toLowerCase().includes(q);
      const subMatch = (p.subCategory || "").toLowerCase().includes(q);
      const tagsMatch = (p.tags || []).some((t) =>
        t.toLowerCase().includes(q)
      );
      const tId = getTemplateId(p.slug).toLowerCase();
      const codeMatch =
        tId === q || tId.replace(/\s+/g, "") === q.replace(/\s+/g, "");

      return (
        idMatch ||
        titleMatch ||
        descMatch ||
        slugMatch ||
        subMatch ||
        tagsMatch ||
        codeMatch
      );
    });

    if (targetIdNum !== null) {
      list.sort((a, b) => {
        const aId = a.slug ? TEMPLATE_STATIC_IDS[a.slug] ?? 0 : 0;
        const bId = b.slug ? TEMPLATE_STATIC_IDS[b.slug] ?? 0 : 0;
        if (aId === targetIdNum) return -1;
        if (bId === targetIdNum) return 1;
        return 0;
      });
    }

    return list;
  }, [categoryTemplates, searchQuery]);

  // Infinite Scroll (24 items per batch)
  const ITEMS_PER_PAGE = 24;
  const [visibleCount, setVisibleCount] = useState<number>(ITEMS_PER_PAGE);
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [activeCategory, searchQuery]);

  const displayedTemplates = useMemo(() => {
    return filteredTemplates.slice(0, visibleCount);
  }, [filteredTemplates, visibleCount]);

  const hasMore = visibleCount < filteredTemplates.length;

  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setVisibleCount((prev) =>
            Math.min(prev + ITEMS_PER_PAGE, filteredTemplates.length)
          );
        }
      },
      { threshold: 0, rootMargin: "800px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, filteredTemplates.length]);

  return (
    <div className="bg-slate-50 min-h-screen text-gray-900">
      {/* PropGrower Hero Banner Carousel */}
      <HeroBannerCarousel slides={TEMPLATES_HERO_SLIDES} />

      {/* Category Info & Lifetime Pass VIP Banner */}
      <div id="catalog" className="max-w-[1200px] mx-auto px-5 relative z-[2]">
        <div className="w-full py-8 md:py-10 flex flex-col items-center justify-center text-center">
          <div className="max-w-[800px] px-4">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 mb-2">
              Website Templates
            </h2>
            <p className="text-sm sm:text-base text-gray-600 max-w-[700px] mx-auto">
              Premium Next.js and React templates for your next business or portfolio.
            </p>
          </div>
        </div>

        {/* All-Access Lifetime Pass VIP Banner */}
        <div
          className="rounded-2xl p-4 sm:p-5 mb-5 flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6 border"
          style={{
            background:
              "linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(217, 119, 6, 0.05) 100%)",
            borderColor: "rgba(245, 158, 11, 0.35)",
          }}
        >
          <div className="w-full md:flex-1">
            <div
              className="float-left mr-3.5 mb-1.5 w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-xl sm:text-2xl shadow-md shrink-0"
              style={{
                background: "linear-gradient(135deg, #f59e0b, #d97706)",
                boxShadow: "0 4px 14px rgba(245, 158, 11, 0.4)",
              }}
            >
              👑
            </div>

            <div className="inline">
              <span className="font-extrabold text-[17px] text-gray-900 mr-2">
                All-Templates Lifetime Access Pass
              </span>
              <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500 text-white align-middle mb-0.5">
                LIFETIME PASS
              </span>
            </div>

            <p className="mt-1 text-sm leading-relaxed text-gray-600">
              Full source code for all {totalCount} Next.js templates with lifetime
              future updates for just $149 / Tk 16,000 one-time access (avg.{" "}
              {formattedPerTemplate} each).
            </p>
          </div>

          <div className="w-full md:w-auto flex justify-center md:justify-end shrink-0 pt-1 md:pt-0">
            <Link
              href="/templates/all-templates-access"
              className="px-6 py-2.5 font-bold text-white rounded-xl shadow-md hover:shadow-lg transition-all duration-200 text-sm flex items-center justify-center no-underline"
              style={{
                background: "linear-gradient(90deg, #f59e0b, #d97706)",
              }}
            >
              Get All-Access Pass ➔
            </Link>
          </div>
        </div>
      </div>

      {/* Sticky 3-Tier Stepped Silhouette Dock */}
      <TemplatesNavbar
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter templates by name, keyword or technology..."
        filteredCount={filteredTemplates.length}
        totalCount={categoryTemplates.length}
        entityLabel="Templates"
      />

      {/* Templates Grid Container */}
      <div
        ref={gridRef}
        className="w-full max-w-[1200px] mx-auto px-2 sm:px-4 md:px-5 pt-1 sm:pt-2.5 pb-16 relative z-[2]"
        style={{ scrollMarginTop: "120px" }}
      >
        <div
          key={`${activeCategory}-${searchQuery}`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-5"
        >
          {displayedTemplates.map((product) => (
            <div key={product._id} className="h-full">
              <TemplateCard product={product} />
            </div>
          ))}
        </div>

        {/* Infinite Scroll Sentinel */}
        {hasMore && (
          <div
            ref={observerTarget}
            className="flex flex-col items-center justify-center py-12 gap-2.5"
          >
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-gray-500">
              Loading more templates...
            </span>
          </div>
        )}

        {!hasMore && filteredTemplates.length > ITEMS_PER_PAGE && (
          <div className="text-center py-10">
            <span className="text-xs text-gray-500 px-4 py-1.5 rounded-full bg-white border border-gray-200 shadow-2xs">
              ✨ All {filteredTemplates.length} templates loaded
            </span>
          </div>
        )}

        {filteredTemplates.length === 0 && (
          <div className="text-center py-20 px-4">
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {searchQuery
                ? `No templates found for "${searchQuery}"`
                : "No templates found"}
            </h3>
            <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
              {searchQuery
                ? "Try checking for spelling errors or searching by template ID (e.g. ID: 15) or keyword."
                : "Try selecting a different category."}
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Clear Search
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleCategoryChange("all")}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                View All Templates
              </button>
            )}
          </div>
        )}
      </div>

      {/* Turnkey 48h SLA Section (target for Hero #how-it-works CTA) */}
      <section
        id="how-it-works"
        className="py-14 bg-white border-t border-gray-200"
      >
        <div className="max-w-[1200px] mx-auto px-5">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              48-Hour Turnkey Deployment
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              Buy Clean Code ($27) or Order Done-For-You Launch ($99)
            </h3>
            <p className="text-sm text-gray-600 mt-2">
              Need us to customize branding, connect your custom domain, and deploy live? Every template includes our optional 48-hour turnkey setup.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Zap,
                title: "01. Choose Template",
                desc: "Pick any production-ready template from our 105+ catalog.",
              },
              {
                icon: CheckCircle2,
                title: "02. Share Branding",
                desc: "Send your logo, copy, WhatsApp/booking details & domain.",
              },
              {
                icon: Rocket,
                title: "03. 48h Edge Setup",
                desc: "We customize, configure SSL & optimize performance to 99+.",
              },
              {
                icon: ShieldCheck,
                title: "04. Full Ownership",
                desc: "Receive full repository & deployment access with Pay-After-Live confidence.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="p-5 rounded-2xl bg-slate-50 border border-gray-200 space-y-2"
                >
                  <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-gray-900 text-sm">
                    {step.title}
                  </h4>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="mt-6 text-center text-xs text-gray-500 flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Average turnaround: under 48 hours from brief confirmation.</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default TemplatesClient;
