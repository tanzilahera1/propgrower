import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getPublishedTemplates } from "@/lib/templatesData";
import AllTemplatesAccessClient from "./AllTemplatesAccessClient";

export const metadata: Metadata = {
  title: "All-Templates Lifetime Access Pass | PropGrower",
  description:
    "Unlock lifetime access to 105+ production-ready Next.js website templates with commercial client license via bKash, Nagad, Rocket, Payoneer, or WhatsApp.",
};

async function AllTemplatesPassLoader() {
  const templates = await getPublishedTemplates();
  const totalCount = templates.length || 105;

  return <AllTemplatesAccessClient totalCount={totalCount} />;
}

export default function AllTemplatesAccessPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-20 min-h-screen animate-pulse space-y-6">
          <div className="h-56 rounded-3xl bg-gray-200" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
            <div className="lg:col-span-6 h-96 rounded-2xl bg-gray-200" />
            <div className="lg:col-span-6 h-[560px] rounded-3xl bg-gray-200" />
          </div>
        </div>
      }
    >
      <AllTemplatesPassLoader />
    </Suspense>
  );
}
