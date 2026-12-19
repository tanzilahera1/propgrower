"use client";

import React, { useRef, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Eye, ExternalLink } from "lucide-react";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";
import { ITemplateProductClient } from "@/types/template";
import {
  getDiscountedPrice,
  getBdPrice,
  formatPrice,
  getDiscountPercentage,
} from "@/utils/templatePrice";
import { getTemplateLiveDemoUrl } from "@/utils/templateShowcase";
import { getTemplateId } from "@/utils/templateIds";
import WebsiteLiveThumbnail from "./WebsiteLiveThumbnail";

export default function TemplateCard({
  product,
}: {
  product: ITemplateProductClient;
}) {
  const [cardRef, isVisible] = useIntersectionObserver<HTMLDivElement>({
    threshold: 0.1,
    freezeOnceVisible: true,
  });
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isInViewport, setIsInViewport] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const liveDemoUrl = getTemplateLiveDemoUrl(product);
  const templateId = getTemplateId(product.slug);

  const currentPrice = getDiscountedPrice(
    product.regularPriceUSD,
    product.salePriceUSD
  );
  const bdPrice = getBdPrice(currentPrice, product.salePriceBDT);
  const hasDiscount = Boolean(
    product.regularPriceUSD &&
      currentPrice &&
      product.regularPriceUSD > currentPrice
  );
  const discountPercent = getDiscountPercentage(
    product.regularPriceUSD,
    currentPrice
  );

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsInViewport(entry.isIntersecting);
        });
      },
      { threshold: 0.9, rootMargin: "-10% 0px -10% 0px" }
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      className={`transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] h-full ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
      }`}
    >
      <div className="h-full rounded-[20px] overflow-hidden flex flex-col bg-white border border-gray-200 hover:border-blue-400/70 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 shadow-xs">
        {/* Cover Thumbnail with Scrolling Screenshot Preview */}
        <div
          ref={scrollContainerRef}
          className={`scroll-container relative w-full aspect-4/3 overflow-hidden border-b border-gray-200 ${
            isInViewport ? "in-viewport" : ""
          }`}
        >
          {templateId && (
            <span
              className="absolute top-2.5 right-2.5 z-25 text-[11px] font-mono font-bold px-2 py-0.5 rounded-md pointer-events-none"
              style={{
                background: "rgba(0, 0, 0, 0.68)",
                color: "rgba(255, 255, 255, 0.95)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
              }}
            >
              {templateId}
            </span>
          )}

          {liveDemoUrl ? (
            <Link
              href={`/templates/${product.slug}`}
              prefetch={false}
              className="block w-full h-full"
            >
              <WebsiteLiveThumbnail
                demoUrl={liveDemoUrl}
                thumbnailUrl={product.thumbnail}
                title={product.title}
                isHovered={isHovered}
                isInViewport={isInViewport}
                aspectRatio="4/3"
                roundedMode="top"
              />
            </Link>
          ) : (
            <Link
              href={`/templates/${product.slug}`}
              prefetch={false}
              className="block w-full h-full relative"
            >
              {!imageLoaded && (
                <div className="w-full h-full absolute inset-0 bg-gray-100 animate-pulse" />
              )}
              <div
                className="scrolling-image absolute top-0 left-0 w-full min-h-[100cqh] transition-opacity duration-300"
                style={{ opacity: imageLoaded ? 1 : 0 }}
              >
                <Image
                  src={product.thumbnail}
                  alt={product.title}
                  width={600}
                  height={1500}
                  className="w-full min-h-[100cqh] h-auto object-cover object-top block"
                  sizes="(max-width: 768px) 100vw, 350px"
                  onLoad={() => setImageLoaded(true)}
                />
              </div>
            </Link>
          )}
        </div>

        {/* Card Body */}
        <div className="p-5 flex-1 flex flex-col">
          <Link
            href={`/templates/${product.slug}`}
            prefetch={false}
            className="text-inherit no-underline"
          >
            <h3
              title={product.title}
              className="font-bold m-0 mb-2 line-clamp-2 text-gray-900 text-base sm:text-lg hover:text-blue-600 transition-colors"
            >
              {product.title}
            </h3>
          </Link>

          <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed grow">
            {product.description}
          </p>

          {/* Price Section */}
          <div className="mt-auto pt-3 w-full">
            <div className="flex justify-between items-start">
              <div className="flex flex-col">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-bold text-2xl text-blue-600 leading-tight">
                    {formatPrice(currentPrice, "USD")}
                  </span>
                  {hasDiscount && (
                    <span className="text-sm line-through text-gray-400">
                      {formatPrice(product.regularPriceUSD, "USD")}
                    </span>
                  )}
                </div>
                <span className="text-xs text-gray-500 mt-0.5">
                  or ( {formatPrice(bdPrice, "BDT")} )
                </span>
              </div>

              {hasDiscount && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200">
                  {discountPercent}% OFF
                </span>
              )}
            </div>

            <div className="flex gap-2 mt-4 items-center">
              <Link
                href={`/templates/${product.slug}`}
                prefetch={false}
                className="flex-1 no-underline"
              >
                <span
                  onMouseEnter={() => setIsHovered(true)}
                  onMouseLeave={() => setIsHovered(false)}
                  className="w-full h-11 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.45)] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Eye size={16} />
                  <span>View Details</span>
                </span>
              </Link>
              {liveDemoUrl && (
                <a
                  href={liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline"
                  title="Live Demo on official subdomain"
                >
                  <span className="h-11 rounded-xl px-3 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 hover:border-blue-300 transition-colors">
                    <ExternalLink size={14} />
                    <span className="hidden sm:inline">Live Demo</span>
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
