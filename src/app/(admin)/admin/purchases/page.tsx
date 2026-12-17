import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import PurchasesClient from "./PurchasesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Template Purchases & Verification | PropGrower Admin",
  description:
    "Verify bKash, Nagad, and Rocket template orders, manage All-Templates Passes, and record manual orders.",
  robots: { index: false, follow: false },
};

export default async function AdminPurchasesPage() {
  await connection();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
          Loading Template Purchases Console...
        </div>
      }
    >
      <PurchasesClient />
    </Suspense>
  );
}
