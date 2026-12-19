import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronLeft } from "lucide-react";
import { auth } from "@/auth";
import { isStaffRole } from "@/types/enums";
import { AccountSettingsSection } from "@/components/dashboard/AccountSettingsSection";

export const metadata: Metadata = {
  title: "Account & Security Settings",
  description:
    "Manage your PropGrower profile, password security, API access, and staff webhook preferences.",
  robots: {
    index: false,
    follow: false,
  },
};

async function SettingsContent() {
  await connection();
  const session = await auth();
  const isStaff = isStaffRole(session?.user?.role);
  return <AccountSettingsSection isStaff={isStaff} />;
}

export default function DashboardSettingsPage() {
  return (
    <div className="w-full min-h-screen bg-[#fbfbfa] text-stone-900 pt-17 sm:pt-22 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200/80 pb-4">
          <div className="space-y-1">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-950 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to My Service Workspace</span>
            </Link>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-stone-950">
              Account & Password Settings
            </h1>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-stone-500">
              Loading account settings...
            </div>
          }
        >
          <SettingsContent />
        </Suspense>
      </div>
    </div>
  );
}
