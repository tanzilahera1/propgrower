import React, { Suspense } from "react";
import type { Metadata } from "next";
import TemplatesClient from "./TemplatesClient";
import { getPublishedTemplates } from "@/lib/templatesData";

export const metadata: Metadata = {
  title: "Website Templates & Full-Stack Next.js Systems | PropGrower",
  description:
    "Explore 105+ production-ready Next.js website templates with Scrolling Screenshot Preview, instant live demos, source code access, and 48-hour turnkey launch.",
  keywords: [
    "Next.js website templates",
    "React Tailwind CSS templates",
    "production ready website code",
    "PropGrower templates",
    "turnkey website launch 48 hours",
  ],
  alternates: {
    canonical: "https://propgrower.com/templates",
  },
  openGraph: {
    title: "Website Templates & Full-Stack Next.js Systems | PropGrower",
    description:
      "Explore 105+ production-ready Next.js website templates with instant live demos and 48-hour turnkey launch.",
    url: "https://propgrower.com/templates",
    siteName: "PropGrower",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "PropGrower Website Templates",
      },
    ],
    locale: "en_US",
    type: "website",
  },
};

async function TemplatesCatalogLoader() {
  const templates = await getPublishedTemplates();
  return <TemplatesClient templates={templates} />;
}

export default function TemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 pt-14 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-gray-500">
              Loading templates catalog...
            </span>
          </div>
        </div>
      }
    >
      <TemplatesCatalogLoader />
    </Suspense>
  );
}
