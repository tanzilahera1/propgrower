"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Crown,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ITemplateProductClient } from "@/types/template";
import {
  formatPrice,
  getBdPrice,
  getDiscountPercentage,
  getDiscountedPrice,
} from "@/utils/templatePrice";
import { getTemplateId } from "@/utils/templateIds";
import { getTemplateLiveDemoUrl } from "@/utils/templateShowcase";
import { getCompanyWhatsAppUrl } from "@/data/contact";
import { WhatsAppIcon } from "@/socialCustomSVGIcon/SocialCustomSVGIcon";
import ManualCheckoutForm from "@/components/templates/ManualCheckoutForm";

interface CheckoutClientProps {
  product: ITemplateProductClient;
}

export default function CheckoutClient({ product }: CheckoutClientProps) {
  const currentPriceUSD = getDiscountedPrice(
    product.regularPriceUSD,
    product.salePriceUSD
  );
  const bdPrice = getBdPrice(currentPriceUSD, product.salePriceBDT);
  const discountPercentage = getDiscountPercentage(
    product.regularPriceUSD,
    currentPriceUSD
  );
  const regularBDT = getBdPrice(product.regularPriceUSD);
  const templateId = getTemplateId(product.slug);
  const liveDemoUrl = getTemplateLiveDemoUrl(product);

  const whatsappDirectUrl = getCompanyWhatsAppUrl(
    `Hi PropGrower team, I want to pay via International Card / Payoneer for "${product.title}" [${templateId || product.slug}] (${formatPrice(currentPriceUSD, "USD")} / ${formatPrice(bdPrice, "BDT")}).`
  );

  return (
    <div className="bg-slate-50 min-h-screen pt-16 sm:pt-20 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Back link & header */}
        <div>
          <Link
            href={`/templates/${product.slug}`}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors no-underline mb-3"
          >
            <ArrowLeft size={15} />
            <span>Back to Template Details</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 m-0 tracking-tight">
            Complete Your Order
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-0">
            Instant manual checkout via bKash, Nagad, or Rocket — full Next.js
            source code delivered directly to your inbox.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Checkout Payment Flow */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs">
              <ManualCheckoutForm
                mode="single"
                productSlug={product.slug}
                productTitle={product.title}
                amountBDT={bdPrice}
                amountUSD={currentPriceUSD}
                bkashNumber={product.payment?.manual?.bkashNumber}
                nagadNumber={product.payment?.manual?.nagadNumber}
                submitLabel="Submit Order"
              />
            </div>

            {/* International Card / Payoneer / WhatsApp Option */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs sm:text-sm font-bold text-gray-900 m-0">
                  Paying from outside Bangladesh?
                </p>
                <p className="text-xs text-gray-600 mt-0.5 mb-0">
                  We accept Visa/Mastercard, Payoneer, and Wise via WhatsApp
                  checkout (${currentPriceUSD} USD).
                </p>
              </div>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs whitespace-nowrap shadow-xs transition-colors no-underline shrink-0"
              >
                <WhatsAppIcon />
                <span>Order via WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Right Column: Sticky Order Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
                Order Summary
              </h2>

              <div className="flex gap-3.5 items-start pb-4 border-b border-gray-100">
                <div className="relative w-20 h-16 rounded-xl overflow-hidden border border-gray-200 bg-gray-100 shrink-0">
                  <Image
                    src={product.thumbnail}
                    alt={product.title}
                    fill
                    className="object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  {templateId && (
                    <span className="inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                      {templateId}
                    </span>
                  )}
                  <h3 className="text-sm font-bold text-gray-900 leading-snug m-0 line-clamp-2">
                    {product.title}
                  </h3>
                  {liveDemoUrl && (
                    <a
                      href={liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline no-underline"
                    >
                      <ExternalLink size={11} />
                      <span>Preview Live Demo</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Breakdown */}
              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-gray-600">
                  <span>Regular Price</span>
                  <span
                    className={
                      discountPercentage > 0
                        ? "line-through text-gray-400"
                        : "font-semibold text-gray-900"
                    }
                  >
                    {formatPrice(regularBDT, "BDT")}
                  </span>
                </div>

                {discountPercentage > 0 && (
                  <div className="flex items-center justify-between text-emerald-700 font-medium">
                    <span>Discount ({discountPercentage}% OFF)</span>
                    <span>
                      -{formatPrice(Math.max(0, regularBDT - bdPrice), "BDT")}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-gray-600">
                  <span>License Type</span>
                  <span className="font-semibold text-gray-800">
                    Full Source Code
                  </span>
                </div>
              </div>

              <div className="border-t border-dashed border-gray-200 pt-3 flex items-baseline justify-between">
                <span className="text-sm font-bold text-gray-900">
                  Total Payable
                </span>
                <div className="text-right">
                  <div className="text-2xl font-black text-blue-600">
                    {formatPrice(bdPrice, "BDT")}
                  </div>
                  <div className="text-xs text-gray-500">
                    (approx. {formatPrice(currentPriceUSD, "USD")})
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-gray-200 p-3.5 space-y-2">
                <div className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                  <span>What You Receive</span>
                </div>
                <ul className="text-xs text-gray-600 space-y-1.5 pl-0 m-0 list-none">
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      size={13}
                      className="text-emerald-600 shrink-0"
                    />
                    <span>Clean Next.js / React source code ZIP / repo</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      size={13}
                      className="text-emerald-600 shrink-0"
                    />
                    <span>Lifetime updates & commercial client usage</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      size={13}
                      className="text-emerald-600 shrink-0"
                    />
                    <span>Setup documentation & WhatsApp support</span>
                  </li>
                </ul>
              </div>

              {/* Upsell to All-Templates Pass */}
              <Link
                href="/templates/all-templates-access"
                className="flex items-center justify-between gap-2 p-3 rounded-xl border border-amber-300 bg-amber-50/70 hover:bg-amber-50 transition-colors no-underline"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Crown size={16} className="text-amber-600 shrink-0" />
                  <span className="text-xs font-bold text-amber-900 truncate">
                    Or unlock ALL 105+ templates for Tk 16,000
                  </span>
                </div>
                <Sparkles size={14} className="text-amber-700 shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
