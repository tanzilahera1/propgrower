"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";

const WEBSITE_SUBS = [
  { id: "all", label: "All Templates" },
  { id: "ecommerce", label: "E-commerce" },
  { id: "services", label: "Services" },
  { id: "portfolio", label: "Portfolio" },
  { id: "education", label: "Education" },
  { id: "real-estate", label: "Real Estate" },
  { id: "health", label: "Health" },
  { id: "legal", label: "Legal" },
  { id: "charity", label: "Charity" },
];

interface TemplatesNavbarProps {
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filteredCount: number;
  totalCount: number;
  entityLabel?: string;
}

export default function TemplatesNavbar({
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Filter templates by name, keyword or technology...",
  filteredCount,
  totalCount,
  entityLabel = "templates",
}: TemplatesNavbarProps) {
  const [stickyTop, setStickyTop] = useState(56);
  const [isScrolled, setIsScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setIsMac(
        /Mac|iPod|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
      );
    }
  }, []);

  // Global shortcut: Ctrl+K or Cmd+K or '/' to focus search, ESC to clear & blur
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInputFocused =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === "/" && !isInputFocused) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        if (searchInputRef.current === document.activeElement) {
          if (searchQuery) {
            onSearchChange("");
          }
          searchInputRef.current?.blur();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSearchChange, searchQuery]);

  // Synchronize sticky offset with fixed PublicNavbar visibility
  useEffect(() => {
    const updateStickyTop = () => {
      const headerEl = document.getElementById("public-navbar-header");
      if (!headerEl) {
        setStickyTop(0);
        return;
      }
      const isVisible = headerEl.getAttribute("data-visible") !== "0";
      if (!isVisible) {
        setStickyTop(0);
      } else {
        setStickyTop(headerEl.offsetHeight || 56);
      }
    };

    updateStickyTop();

    const headerEl = document.getElementById("public-navbar-header");
    let mutationObserver: MutationObserver | null = null;
    if (headerEl) {
      mutationObserver = new MutationObserver(updateStickyTop);
      mutationObserver.observe(headerEl, {
        attributes: true,
        attributeFilter: ["data-visible", "class"],
      });
    }

    const handleNavbarEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{
        visible: boolean;
        height: number;
      }>;
      if (customEvent.detail) {
        setStickyTop(
          customEvent.detail.visible ? customEvent.detail.height || 56 : 0
        );
      }
    };

    const handleScroll = () => {
      updateStickyTop();
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("publicnavbar-visibility", handleNavbarEvent);
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", updateStickyTop);

    return () => {
      mutationObserver?.disconnect();
      window.removeEventListener("publicnavbar-visibility", handleNavbarEvent);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateStickyTop);
    };
  }, []);

  return (
    <div
      ref={navRef}
      className="sticky z-40 w-full px-0 sm:px-4 pt-0 pb-1 pointer-events-none"
      style={{
        position: "sticky",
        top: `${stickyTop}px`,
        background: "transparent",
        transition: "top 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
      }}
    >
      {/* Unified Stepped Silhouette Dock */}
      <div className="pointer-events-auto mx-auto w-full sm:w-fit max-w-full sm:max-w-[96vw] flex flex-col items-center justify-center transition-all duration-300 drop-shadow-md sm:drop-shadow-xl">
        {/* Tier 1: Category Tabs Tier */}
        <div
          className={`relative z-30 flex items-center justify-start sm:justify-center transition-all duration-300 w-full sm:w-fit max-w-full sm:max-w-[96vw] bg-white/95 backdrop-blur-md border-b sm:border border-gray-200/80 ${
            isScrolled ? "sm:rounded-b-xl" : "sm:rounded-xl"
          } px-2 sm:px-3 py-1.5 overflow-x-auto no-scrollbar`}
        >
          <div className="flex items-center gap-1 min-w-max mx-auto">
            {WEBSITE_SUBS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id)}
                  className={`relative px-3 py-1 text-sm font-medium transition-all duration-200 rounded-lg cursor-pointer whitespace-nowrap select-none ${
                    isActive
                      ? "text-blue-600 font-semibold"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tier 2: Search Input Tier */}
        <div className="relative z-20 flex items-center justify-center transition-all duration-300 bg-white/95 backdrop-blur-md border border-t-0 border-gray-200/80 rounded-b-2xl w-[460px] max-w-[90vw] -mt-px px-3.5 py-1.5 shadow-sm">
          <div className="relative flex items-center w-full">
            <Search
              size={16}
              className="absolute left-2.5 text-gray-400 pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery || ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-8 pr-14 py-1 text-xs sm:text-[13.5px] bg-transparent text-gray-900 placeholder-gray-400 outline-none border-none"
            />

            <div className="absolute right-1 flex items-center gap-1">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    searchInputRef.current?.focus();
                  }}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              ) : (
                <kbd
                  onClick={() => searchInputRef.current?.focus()}
                  className="hidden sm:inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded border border-gray-200 bg-gray-50 text-gray-500 cursor-pointer select-none"
                  title={isMac ? "Press ⌘K to search" : "Press Ctrl+K to search"}
                >
                  {isMac ? "⌘K" : "Ctrl K"}
                </kbd>
              )}
            </div>
          </div>
        </div>

        {/* Tier 3: Available Count Tier */}
        <div className="relative z-10 flex items-center justify-center transition-all duration-300 bg-white/95 backdrop-blur-md border border-t-0 border-gray-200/80 rounded-b-xl w-fit -mt-px px-4 py-1 shadow-xs">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 mr-1.5 ${
              searchQuery ? "bg-blue-600" : "bg-gray-300"
            }`}
          />
          <span className="text-xs font-medium text-gray-500 whitespace-nowrap select-none">
            {searchQuery
              ? `Showing ${filteredCount} of ${totalCount} ${entityLabel.toLowerCase()}`
              : `${totalCount} ${entityLabel.toLowerCase()} available`}
          </span>
        </div>
      </div>
    </div>
  );
}
