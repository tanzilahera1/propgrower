"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export interface CoordinatorStatusData {
  authenticated: boolean;
  isCoordinator: boolean;
  isAdmin?: boolean;
  partnerInfo: {
    name?: string;
    email?: string;
    whatsapp?: string;
    territory?: string;
    agreedSplit?: string;
    status?: string;
  } | null;
  summary: {
    totalSubmitted: number;
    inMarketing: number;
    viewingsAssigned: number;
    dealsClosed: number;
    totalCommission: number;
    coordinatorShare70: number;
    platformShare30: number;
    platformDue30: number;
  } | null;
}

export function useCoordinatorStatus() {
  const { status: authStatus } = useSession();
  const [data, setData] = useState<CoordinatorStatusData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authStatus === "loading") return;
    const controller = new AbortController();
    fetch("/api/coordinator/rooms", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: CoordinatorStatusData | null) => {
        if (json) setData(json);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [authStatus]);

  return { data, loading };
}
