import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import AdminTemplatesClient from "./AdminTemplatesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Template Catalog Manager | PropGrower Admin",
  description:
    "Manage 105+ Next.js templates: pricing, live demo routes, download links, and publish status.",
  robots: { index: false, follow: false },
};

export default async function AdminTemplatesPage() {
  await connection();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
          Loading Template Catalog Manager...
        </div>
      }
    >
      <AdminTemplatesClient />
    </Suspense>
  );
}
