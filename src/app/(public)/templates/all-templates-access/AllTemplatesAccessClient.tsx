"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Crown,
  Infinity as InfinityIcon,
  Mail,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { COMPANY_CONTACT, getCompanyWhatsAppUrl } from "@/data/contact";
import { WhatsAppIcon } from "@/socialCustomSVGIcon/SocialCustomSVGIcon";
import ManualCheckoutForm from "@/components/templates/ManualCheckoutForm";

interface AllTemplatesAccessClientProps {
  totalCount: number;
}

const PASS_FEATURES = [
  {
    title: "All Published Next.js & React Source Codes",
    desc: "Instant access to every web template currently live across portfolios, SaaS, agencies, real estate, hospitality, and e-commerce.",
  },
  {
    title: "Lifetime Free Future Releases",
    desc: "Every new template we publish in the future is automatically added to your access — zero upgrades or renewal fees.",
  },
  {
    title: "Unlimited Commercial Client License",
    desc: "Build and deploy unlimited websites for yourself, startups, or paying freelance & agency clients worldwide.",
  },
  {
    title: "Production-Ready Clean Architecture",
    desc: "Modern App Router, Tailwind CSS, TypeScript, responsive layouts, and clean folder structures ready for Vercel deployment.",
  },
  {
    title: "Priority WhatsApp & Email Technical Support",
    desc: "Need setup help, deployment tips, or customization guidance? Reach our engineering team directly.",
  },
];

export default function AllTemplatesAccessClient({
  totalCount,
}: AllTemplatesAccessClientProps) {
  const avgPrice = Math.max(1, Math.round(149 / totalCount));

  const whatsappIntlUrl = getCompanyWhatsAppUrl(
    `Hi PropGrower team, I want to purchase the All-Templates Lifetime Access Pass (${totalCount}+ Next.js templates) for $149 USD / Tk 16,000 via Card / Payoneer / Direct Order.`
  );

  return (
    <div className="bg-slate-50 min-h-screen pt-16 sm:pt-20 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Back Link */}
        <div>
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors no-underline"
          >
            <ArrowLeft size={15} />
            <span>Back to All Website Templates</span>
          </Link>
        </div>

        {/* Hero Section */}
        <div
          className="rounded-3xl p-6 sm:p-10 border shadow-lg text-center space-y-4"
          style={{
            background:
              "linear-gradient(135deg, #ffffff 0%, rgba(254, 243, 199, 0.5) 100%)",
            borderColor: "rgba(245, 158, 11, 0.45)",
          }}
        >
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-xs font-extrabold uppercase tracking-wider">
            <Crown size={14} className="text-amber-600" />
            <span>Lifetime Developer & Agency Pass</span>
          </span>

          <h1 className="text-3xl sm:text-5xl font-black text-gray-900 tracking-tight m-0">
            Unlock All{" "}
            <span className="text-amber-600">{totalCount}+ Websites</span>
          </h1>

          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto m-0 leading-relaxed">
            Stop buying websites one by one. Grab the entire PropGrower
            production library, full commercial client rights, and every future
            release for just{" "}
            <strong className="text-gray-900">~${avgPrice} per template</strong>!
          </p>

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 max-w-4xl mx-auto">
            <div className="rounded-2xl bg-white border border-amber-200/80 p-3.5 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-amber-600 flex items-center justify-center gap-1.5">
                <Code2 size={20} />
                <span>{totalCount}+</span>
              </div>
              <div className="text-xs font-semibold text-gray-600 mt-0.5">
                Websites Included
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-blue-200/80 p-3.5 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-blue-600 flex items-center justify-center gap-1.5">
                <InfinityIcon size={20} />
                <span>Lifetime</span>
              </div>
              <div className="text-xs font-semibold text-gray-600 mt-0.5">
                All Future Updates
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-emerald-200/80 p-3.5 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-emerald-600 flex items-center justify-center gap-1.5">
                <ShieldCheck size={20} />
                <span>Unlimited</span>
              </div>
              <div className="text-xs font-semibold text-gray-600 mt-0.5">
                Client Projects
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-purple-200/80 p-3.5 shadow-xs">
              <div className="text-xl sm:text-2xl font-black text-purple-600 flex items-center justify-center gap-1.5">
                <Zap size={20} />
                <span>Fast</span>
              </div>
              <div className="text-xs font-semibold text-gray-600 mt-0.5">
                Verified Delivery
              </div>
            </div>
          </div>
        </div>

        {/* Main Two-Column Content: Benefits + WA Left, Checkout Form Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Column: Benefits, ROI Comparison & Payoneer/Card/WhatsApp */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl bg-white border border-gray-200 p-6 shadow-xs space-y-4">
              <h2 className="text-xl font-extrabold text-gray-900 m-0 flex items-center gap-2">
                <Sparkles size={19} className="text-amber-600 shrink-0" />
                <span>Everything You Get Inside</span>
              </h2>

              <div className="space-y-3.5">
                {PASS_FEATURES.map((feat) => (
                  <div key={feat.title} className="flex items-start gap-3">
                    <CheckCircle2
                      size={18}
                      className="text-emerald-600 mt-0.5 shrink-0"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 m-0">
                        {feat.title}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5 mb-0 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ROI Comparison */}
            <div className="rounded-2xl bg-white border border-amber-300/80 p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Unmatched Value Comparison
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                  SAVE 90%+
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl bg-slate-50 border border-gray-200 p-3.5">
                  <div className="text-[11px] font-semibold text-gray-500">
                    Individual Total Value
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-gray-400 line-through mt-0.5">
                    $2,500+ USD
                  </div>
                  <div className="text-[11px] text-gray-400">
                    ~Tk 2,75,000+
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5">
                  <div className="text-[11px] font-bold text-amber-800">
                    Today One-Time Pass
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-amber-700 mt-0.5">
                    Tk 16,000
                  </div>
                  <div className="text-[11px] font-semibold text-amber-700">
                    or $149 USD International
                  </div>
                </div>
              </div>
            </div>

            {/* Payoneer / Card / Instant WhatsApp Support */}
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-6 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-extrabold text-gray-900 m-0">
                  Prefer WhatsApp, Payoneer, or Card?
                </h3>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
                  $149 USD / Tk 16,000
                </span>
              </div>

              <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                Outside Bangladesh or want quick guidance before paying? Message
                our team directly on WhatsApp for Payoneer, Wise, Visa/Mastercard
                checkout links, or instant manual setup support.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={whatsappIntlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-11 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors no-underline"
                >
                  <WhatsAppIcon />
                  <span>Chat & Pay via WhatsApp</span>
                </a>

                <a
                  href={`mailto:${COMPANY_CONTACT.email}?subject=All-Templates%20Lifetime%20Access%20Pass%20Inquiry`}
                  className="h-11 px-4 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors no-underline"
                >
                  <Mail size={15} />
                  <span>Email Team</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Full Manual Checkout Form */}
          <div className="lg:col-span-6 lg:sticky lg:top-20">
            <div className="rounded-3xl bg-white border-2 border-amber-400 p-5 sm:p-7 shadow-xl shadow-amber-500/10 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
                <div>
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 mb-1.5">
                    One-Time Payment Pass
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 m-0">
                    Get Your All-Access Pass
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-2xl sm:text-3xl font-black text-amber-600">
                    Tk 16,000
                  </div>
                  <div className="text-xs font-semibold text-gray-500">
                    or $149 USD
                  </div>
                </div>
              </div>

              <ManualCheckoutForm
                mode="all-pass"
                productTitle="All-Templates Lifetime Developer Pass"
                amountBDT={16000}
                amountUSD={149}
                submitLabel="Complete Order & Get Access"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
