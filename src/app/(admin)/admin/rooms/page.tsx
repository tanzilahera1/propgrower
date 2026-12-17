import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import RoomsAdminClient from "./RoomsAdminClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Find-Room Doha & Marketplace Ops | PropGrower Admin",
  description:
    "Manage owner room listings, seeker requests, room matching, and owner commissions across Doha, Madeira, and Dubai.",
  robots: { index: false, follow: false },
};

export default async function AdminRoomsPage() {
  await connection();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
          Loading Find-Room Operations Console...
        </div>
      }
    >
      <RoomsAdminClient />
    </Suspense>
  );
}
