"use client";

import React from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  PlusCircle,
  LayoutDashboard,
  Clock3,
  LogIn,
} from "lucide-react";
import { useCoordinatorStatus } from "@/hooks/useCoordinatorStatus";

interface CoordinatorStatusBannerProps {
  territoryName?: string;
}

export function CoordinatorStatusBanner({
  territoryName,
}: CoordinatorStatusBannerProps) {
  const { data: state } = useCoordinatorStatus();

  if (!state) return null;

  if (state.isCoordinator) {
    return (
      <div className="bg-emerald-950 text-white border-b border-emerald-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-mono text-[11px] rounded-[4px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Active Coordinator Partner •{" "}
              {state.partnerInfo?.agreedSplit || "70/30"} Split
            </Badge>
            <span className="text-xs sm:text-sm font-medium text-emerald-100">
              {state.partnerInfo?.territory ||
                territoryName ||
                "Verified Field Territory"}
              {state.summary
                ? ` • ${state.summary.totalSubmitted} Rooms Submitted • ${state.summary.viewingsAssigned} Viewings Active`
                : ""}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link href="/dashboard?tab=coordinator#submit-listing">
              <Button
                size="sm"
                className="bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs h-8 px-3.5 rounded-lg cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
                Submit New Room Listing
              </Button>
            </Link>
            <Link href="/dashboard?tab=coordinator">
              <Button
                size="sm"
                variant="outline"
                className="border-emerald-600 bg-emerald-900/50 hover:bg-emerald-800 text-white text-xs h-8 px-3.5 rounded-lg cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5 mr-1.5" />
                My Rooms & Tenants
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (state.authenticated && state.partnerInfo?.status === "pending_review") {
    return (
      <div className="bg-amber-50 border-b border-amber-200 text-amber-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Clock3 className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Coordinator Application Under Review:</strong>{" "}
              {state.partnerInfo.territory || territoryName || "Requested Hub"}. Once approved, your room submission portal unlocks automatically.
            </span>
          </div>
          <Link
            href="/dashboard"
            className="font-semibold text-amber-800 hover:underline shrink-0"
          >
            Check Account in Dashboard →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-stone-900 text-stone-200 border-b border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span>
          Already an active Field Coordinator (e.g.{" "}
          <strong className="text-amber-400">Doha, Qatar</strong>)? Sign in to submit room photos, video tour links, and track filtered tenant handoffs.
        </span>
        <Link
          href={
            state.authenticated
              ? "/dashboard"
              : "/login?callbackUrl=%2Fdashboard%3Ftab%3Dcoordinator"
          }
          className="inline-flex items-center gap-1.5 font-bold text-amber-400 hover:text-amber-300 shrink-0"
        >
          <LogIn className="w-3.5 h-3.5" />
          {state.authenticated
            ? "Go to My Dashboard →"
            : "Coordinator Login →"}
        </Link>
      </div>
    </div>
  );
}
