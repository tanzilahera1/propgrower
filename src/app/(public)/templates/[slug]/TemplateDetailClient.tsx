"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Share2,
  ArrowRight,
  ExternalLink,
  Crown,
  Check,
  Copy,
  Sparkles,
  CornerRightDown,
  Mail,
  X,
  ArrowLeft,
} from "lucide-react";
import {
  FacebookIcon,
  XIcon,
  WhatsAppIcon,
} from "@/socialCustomSVGIcon/SocialCustomSVGIcon";
import { ITemplateProductClient } from "@/types/template";
import { getTemplateLiveDemoUrl } from "@/utils/templateShowcase";
import { getTemplateId } from "@/utils/templateIds";
import {
  getDiscountedPrice,
  getBdPrice,
  formatPrice,
  getDiscountPercentage,
} from "@/utils/templatePrice";
import WebsiteLiveThumbnail from "@/components/templates/WebsiteLiveThumbnail";
import TemplateCard from "@/components/templates/TemplateCard";
import SpecsContent from "@/components/templates/SpecsContent";
import { getCompanyWhatsAppUrl } from "@/data/contact";

const OverlappingAvatars = () => {
  const logos = [
    { src: "/payment-method-logo/bkash.svg", alt: "bKash" },
    { src: "/payment-method-logo/nagad.svg", alt: "Nagad" },
    { src: "/payment-method-logo/rocket.png", alt: "Rocket" },
  ];

  return (
    <div className="flex items-center -space-x-2.5">
      {logos.map((logo, index) => (
        <div
          key={logo.alt}
          className="w-8 h-8 rounded-full bg-white border-2 border-white overflow-hidden flex items-center justify-center shadow-xs"
          style={{ zIndex: logos.length - index }}
        >
          <Image
            src={logo.src}
            alt={logo.alt}
            width={24}
            height={24}
            className="w-6 h-6 object-contain"
          />
        </div>
      ))}
    </div>
  );
};

interface TemplateDetailClientProps {
  slug: string;
  product: ITemplateProductClient;
  relatedProducts: ITemplateProductClient[];
}

export default function TemplateDetailClient({
  slug,
  product,
  relatedProducts,
}: TemplateDetailClientProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "description">(
    "preview"
  );
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const liveDemoUrl = getTemplateLiveDemoUrl(product);
  const templateId = getTemplateId(product.slug);

  const currentPrice = getDiscountedPrice(
    product.regularPriceUSD,
    product.salePriceUSD
  );
  const bdPrice = getBdPrice(currentPrice, product.salePriceBDT);
  const discountPercentage = getDiscountPercentage(
    product.regularPriceUSD,
    currentPrice
  );

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-viewport");
          } else {
            entry.target.classList.remove("in-viewport");
          }
        });
      },
      { threshold: 0, rootMargin: "200px 0px 200px 0px" }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [activeTab]);

  const ensureExternalUrl = (url: string) => {
    if (!url) return "";
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `https://${url}`;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Error copying:", err);
    }
  };

  const shareToSocial = (
    platform: "facebook" | "twitter" | "whatsapp" | "email"
  ) => {
    const shareUrl = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(product.title);
    const urls = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
      twitter: `https://twitter.com/intent/tweet?url=${shareUrl}&text=${title}`,
      whatsapp: `https://api.whatsapp.com/send?text=${title}%20-%20${shareUrl}`,
      email: `mailto:?subject=${title}&body=${shareUrl}`,
    };
    window.open(urls[platform], "_blank", "noopener,noreferrer");
  };

  const whatsappTurnkeyUrl = getCompanyWhatsAppUrl(
    `Hi PropGrower team, I want to order 'Launch for Me (48h Turnkey)' for template: ${product.title} [${templateId || slug}] ($99 / Tk 9,999).`
  );

  return (
    <div className="bg-slate-50 min-h-screen pt-16 sm:pt-20 pb-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Top Back Navigation */}
        <div className="mb-4">
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors no-underline"
          >
            <ArrowLeft size={15} />
            <span>Back to All Templates</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Browser Frame / Scrolling Screenshot Preview Tabs */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-200 bg-white">
              {/* Tab Header Bar */}
              <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/70 px-3 py-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab("preview")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      activeTab === "preview"
                        ? "bg-white text-blue-600 shadow-xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("description")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      activeTab === "description"
                        ? "bg-white text-blue-600 shadow-xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Description
                  </button>
                </div>

                {liveDemoUrl && (
                  <a
                    href={liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors no-underline"
                  >
                    <ExternalLink size={13} />
                    <span>Live Demo</span>
                  </a>
                )}
              </div>

              {/* Tab Content */}
              {activeTab === "preview" ? (
                <div className="preview-container h-[520px] relative overflow-hidden">
                  <div
                    ref={scrollContainerRef}
                    className="product-scroll-container relative w-full h-full overflow-hidden cursor-ns-resize"
                  >
                    {liveDemoUrl ? (
                      <WebsiteLiveThumbnail
                        demoUrl={liveDemoUrl}
                        thumbnailUrl={product.thumbnail}
                        title={product.title}
                        aspectRatio="auto"
                        height="100%"
                        roundedMode="bottom"
                      />
                    ) : (
                      <>
                        {imageLoading && (
                          <div className="w-full h-full absolute inset-0 bg-gray-100 animate-pulse flex items-center justify-center">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                          </div>
                        )}
                        <div
                          className="product-scrolling-image absolute top-0 left-0 w-full h-auto will-change-transform"
                          style={{ opacity: imageLoading ? 0 : 1 }}
                        >
                          <Image
                            src={product.thumbnail}
                            alt={product.title}
                            width={1200}
                            height={3000}
                            className="w-full h-auto block"
                            priority
                            onLoad={() => setImageLoading(false)}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-[520px] overflow-y-auto p-5 sm:p-6">
                  <h4 className="text-base font-bold text-gray-900 mb-3">
                    About this template
                  </h4>
                  <p className="text-sm text-gray-600 leading-relaxed mb-6">
                    {product.description}
                  </p>

                  <SpecsContent product={product} />
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Product Info Sticky Sidebar */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            <div>
              {templateId && (
                <div className="mb-2">
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                    {templateId}
                  </span>
                </div>
              )}
              <h1 className="text-xl sm:text-2xl font-bold leading-snug text-gray-900 m-0">
                🔖 {product.title}
              </h1>
            </div>

            {/* Price Box */}
            <div className="p-4 sm:p-4.5 rounded-2xl border-2 border-blue-600 bg-white shadow-md shadow-blue-500/10">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-3xl sm:text-4xl font-black text-blue-600">
                  {formatPrice(currentPrice, "USD")}
                </span>
                {product.regularPriceUSD &&
                  product.regularPriceUSD > currentPrice && (
                    <>
                      <span className="line-through text-lg sm:text-xl text-gray-400">
                        {formatPrice(product.regularPriceUSD, "USD")}
                      </span>
                      <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {discountPercentage}% OFF
                      </span>
                    </>
                  )}
              </div>
              <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-0">
                or ( {formatPrice(bdPrice, "BDT")} )
              </p>
            </div>

            {/* Payment Options */}
            <div className="space-y-2.5">
              {product?.payment?.gumroad?.enabled &&
                product?.payment?.gumroad?.productUrl && (
                  <a
                    href={ensureExternalUrl(product.payment.gumroad.productUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-between p-3 rounded-2xl border border-gray-200 bg-white hover:border-blue-500 hover:shadow-md transition-all group no-underline"
                  >
                    <div className="flex items-center gap-3">
                      <Image
                        src="/payment-method-logo/gumroad.png"
                        alt="Gumroad"
                        width={28}
                        height={28}
                        className="w-7 h-7 rounded-full object-contain"
                      />
                      <div>
                        <span className="block text-sm font-bold text-gray-900">
                          Pay on Gumroad
                        </span>
                        <span className="block text-xs text-gray-500">
                          Card/PayPal • Secure Instant Download
                        </span>
                      </div>
                    </div>
                    <ArrowRight
                      size={18}
                      className="text-blue-600 group-hover:translate-x-1 transition-transform"
                    />
                  </a>
                )}

              <div className="relative flex py-1 items-center">
                <div className="grow border-t border-dashed border-gray-200" />
                <span className="shrink mx-3 text-xs text-gray-500 flex items-center gap-1 font-medium">
                  Order Source Code <CornerRightDown size={13} />
                </span>
                <div className="grow border-t border-dashed border-gray-200" />
              </div>

              {product.payment?.manual?.enabled !== false && (
                <Link
                  href={`/templates/checkout/${slug}`}
                  className="w-full flex items-center justify-between p-3 rounded-2xl border border-gray-200 bg-white hover:border-blue-500 hover:shadow-md transition-all group no-underline"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs sm:text-sm font-bold text-gray-900 whitespace-nowrap">
                      Pay with Mobile Banking
                    </span>
                    <OverlappingAvatars />
                  </div>
                  <ArrowRight
                    size={18}
                    className="text-blue-600 group-hover:translate-x-1 transition-transform shrink-0"
                  />
                </Link>
              )}

              {/* Launch For Me (48h Turnkey Setup) */}
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-500/10 to-blue-500/10 border border-emerald-500/30">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-xs sm:text-sm text-emerald-700 flex items-center gap-1.5">
                    <Sparkles size={15} className="text-emerald-600 shrink-0" />
                    <span>Launch for Me (48h Setup)</span>
                  </span>
                  <span className="font-bold text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    $99 / Tk 9,999
                  </span>
                </div>
                <p className="text-[11px] text-gray-600 leading-snug mb-2.5">
                  We configure your domain, customize logo & content, and deploy
                  live within 48 hours.
                </p>
                <a
                  href={whatsappTurnkeyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold text-xs shadow-xs transition-colors no-underline"
                >
                  <WhatsAppIcon />
                  <span>Request Launch on WhatsApp</span>
                </a>
              </div>

              {/* All-Templates Pass Shortcut */}
              <Link
                href="/templates/all-templates-access"
                className="w-full flex items-center justify-between p-3 rounded-xl border border-amber-300 bg-amber-50/70 hover:bg-amber-50 transition-colors no-underline"
              >
                <div className="flex items-center gap-2">
                  <Crown size={16} className="text-amber-600 shrink-0" />
                  <span className="text-xs font-bold text-amber-900">
                    Or unlock all 105+ templates for $149
                  </span>
                </div>
                <ArrowRight size={15} className="text-amber-700 shrink-0" />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="w-full h-10 flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
            >
              <Share2 size={16} />
              <span>Share Template</span>
            </button>
          </div>
        </div>

        {/* Full Specs Below on Desktop/Mobile */}
        <div className="mt-10 p-6 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <h2 className="text-lg font-bold text-gray-900 mb-2">
            Overview & Technical Specifications
          </h2>
          <p className="text-sm text-gray-600 leading-relaxed mb-6">
            {product.description}
          </p>
          <SpecsContent product={product} />
        </div>

        <div className="border-t border-dashed border-gray-200 my-12" />

        {/* Related Templates */}
        {relatedProducts.length > 0 && (
          <div className="mt-8">
            <div className="text-center mb-8">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Related Templates</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                You Might Also Like
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedProducts.map((relProduct) => (
                <TemplateCard key={relProduct._id} product={relProduct} />
              ))}
            </div>
          </div>
        )}

        {/* Share Modal */}
        {shareModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="relative w-full max-w-md rounded-2xl bg-white border border-gray-200 p-6 shadow-2xl">
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={18} />
              </button>

              <h3 className="text-xl font-bold text-gray-900 text-center mb-1">
                Share this template
              </h3>
              <p className="text-xs text-gray-500 text-center mb-6">
                Spread the word about {product.title}
              </p>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => shareToSocial("facebook")}
                  className="h-12 flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
                >
                  <FacebookIcon />
                  <span>Facebook</span>
                </button>
                <button
                  type="button"
                  onClick={() => shareToSocial("twitter")}
                  className="h-12 flex items-center justify-center gap-2 rounded-xl bg-black hover:bg-gray-900 text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
                >
                  <XIcon />
                  <span>X (Twitter)</span>
                </button>
                <button
                  type="button"
                  onClick={() => shareToSocial("whatsapp")}
                  className="h-12 flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
                >
                  <WhatsAppIcon />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => shareToSocial("email")}
                  className="h-12 flex items-center justify-center gap-2 rounded-xl bg-[#EA4335] hover:bg-[#d63d30] text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
                >
                  <Mail size={18} />
                  <span>Email</span>
                </button>
              </div>

              <div className="relative flex py-1 items-center mb-4">
                <div className="grow border-t border-gray-200" />
                <span className="shrink mx-3 text-xs text-gray-400">
                  or copy link
                </span>
                <div className="grow border-t border-gray-200" />
              </div>

              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-50 border border-gray-200">
                <input
                  type="text"
                  readOnly
                  value={
                    typeof window !== "undefined" ? window.location.href : ""
                  }
                  className="flex-1 bg-transparent text-xs text-gray-600 outline-none truncate"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer shrink-0"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
