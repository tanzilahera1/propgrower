"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Crown,
  Download,
  ExternalLink,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCompanyWhatsAppUrl } from "@/data/contact";
import { WhatsAppIcon } from "@/socialCustomSVGIcon/SocialCustomSVGIcon";

interface UserOrderItem {
  _id: string;
  orderId: string;
  orderType: "single-template" | "all-templates-pass";
  productSlug?: string;
  productTitle: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  transactionId?: string;
  status: "pending" | "verified" | "rejected";
  rejectionReason?: string;
  createdAt: string;
  verifiedAt?: string;
  thumbnail?: string | null;
  version?: string;
  subCategory?: string;
  liveDemoUrl?: string | null;
  downloadUrl?: string | null;
  fileFormat?: string;
}

interface AllAccessTemplateItem {
  _id: string;
  slug: string;
  title: string;
  subCategory: string;
  thumbnail: string;
  version: string;
  liveDemoUrl?: string | null;
  downloadUrl?: string | null;
  fileFormat?: string;
}

export default function UserTemplatesSection() {
  const [loading, setLoading] = useState(true);
  const [hasPass, setHasPass] = useState(false);
  const [orders, setOrders] = useState<UserOrderItem[]>([]);
  const [allAccessTemplates, setAllAccessTemplates] = useState<
    AllAccessTemplateItem[]
  >([]);
  const [search, setSearch] = useState("");
  const [showAllCount, setShowAllCount] = useState(12);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard/templates")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.success) return;
        setHasPass(Boolean(data.hasAllTemplatesAccessPass));
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setAllAccessTemplates(
          Array.isArray(data.allAccessTemplates) ? data.allAccessTemplates : []
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allAccessTemplates;
    return allAccessTemplates.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.subCategory.toLowerCase().includes(q)
    );
  }, [allAccessTemplates, search]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-6 animate-pulse space-y-3">
        <div className="h-5 w-52 bg-stone-200 rounded" />
        <div className="h-24 w-full bg-stone-100 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* All-Templates Pass Banner */}
      {hasPass && (
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-white to-amber-50/70 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5 text-amber-600" />
                <span>All-Templates Lifetime Pass Active</span>
              </span>
              <h2 className="text-lg sm:text-xl font-black text-stone-900 m-0">
                {allAccessTemplates.length}+ Next.js Templates Unlocked
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 m-0">
                Download source packages directly below or request repository access on WhatsApp anytime.
              </p>
            </div>
            <a
              href={getCompanyWhatsAppUrl(
                "Hi PropGrower team, I hold an active All-Templates Lifetime Pass and would like source access support."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs shrink-0 no-underline"
            >
              <WhatsAppIcon />
              <span>WhatsApp Repo Support</span>
            </a>
          </div>

          {/* Search Unlocked Library */}
          {allAccessTemplates.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-amber-200/70">
              <div className="relative max-w-sm">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search unlocked templates..."
                  className="pl-9 h-9 text-xs bg-white border-amber-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredCatalog.slice(0, showAllCount).map((tmpl) => (
                  <div
                    key={tmpl._id}
                    className="rounded-xl border border-stone-200 bg-white p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      {tmpl.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={tmpl.thumbnail}
                          alt={tmpl.title}
                          className="w-16 h-12 rounded-lg object-cover object-top border border-stone-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-stone-900 line-clamp-2 m-0">
                          {tmpl.title}
                        </h4>
                        <span className="inline-block text-[10px] font-mono text-stone-500 capitalize mt-0.5">
                          {tmpl.subCategory} • v{tmpl.version}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                      {tmpl.downloadUrl ? (
                        <a
                          href={tmpl.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold flex items-center justify-center gap-1 no-underline"
                        >
                          <Download className="w-3 h-3 text-amber-400" />
                          <span>Download</span>
                        </a>
                      ) : (
                        <a
                          href={getCompanyWhatsAppUrl(
                            `Hi PropGrower team, I have the All-Templates Pass and want the source ZIP/repo link for "${tmpl.title}" (${tmpl.slug}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold flex items-center justify-center gap-1 no-underline"
                        >
                          <Download className="w-3 h-3 text-amber-400" />
                          <span>Get Source ZIP</span>
                        </a>
                      )}
                      {tmpl.liveDemoUrl && (
                        <a
                          href={tmpl.liveDemoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-2.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 text-[11px] font-semibold flex items-center gap-1 no-underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Demo</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {filteredCatalog.length > showAllCount && (
                <div className="text-center pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllCount((c) => c + 12)}
                    className="rounded-xl text-xs font-semibold"
                  >
                    Show More ({filteredCatalog.length - showAllCount} remaining)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Customer Real Template Orders */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-stone-900 m-0">
              Your Template Orders & Downloads
            </h2>
            <p className="text-xs text-stone-500 m-0">
              Live status and download links synced with your account email.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/templates">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl border-stone-300 text-xs font-semibold"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600 mr-1" />
                <span>Browse Templates</span>
              </Button>
            </Link>
            {!hasPass && (
              <Link href="/templates/all-templates-access">
                <Button
                  size="sm"
                  className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                >
                  <Crown className="w-3.5 h-3.5 mr-1" />
                  <span>All-Pass (Tk 16,000)</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-center space-y-2">
            <p className="text-sm font-bold text-stone-800 m-0">
              No website template orders found for your email yet
            </p>
            <p className="text-xs text-stone-500 m-0">
              Purchase any Next.js template via bKash, Nagad, or Rocket and it
              will appear here immediately for instant tracking & download.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {orders.map((order) => (
              <div
                key={order._id}
                className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {order.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={order.thumbnail}
                      alt={order.productTitle}
                      className="w-20 h-14 rounded-xl object-cover object-top border border-stone-200 shrink-0"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-stone-900 bg-stone-100 px-2 py-0.5 rounded">
                        {order.orderId}
                      </span>
                      {order.status === "verified" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified & Unlocked
                        </span>
                      )}
                      {order.status === "pending" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          Pending Verification
                        </span>
                      )}
                      {order.status === "rejected" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold">
                          <XCircle className="w-3 h-3" />
                          Rejected
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900 m-0 truncate">
                      {order.productTitle}
                    </h3>
                    <p className="text-xs text-stone-500 font-mono m-0">
                      {order.currency === "BDT"
                        ? `Tk ${order.amount.toLocaleString()}`
                        : `$${order.amount}`}{" "}
                      •{" "}
                      {order.paymentMethod.replace("manual-", "").toUpperCase()}
                      {order.transactionId ? ` • TrxID: ${order.transactionId}` : ""}
                    </p>
                    {order.status === "rejected" && order.rejectionReason && (
                      <p className="text-xs text-red-600 m-0">
                        Reason: {order.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {order.status === "verified" ? (
                    order.orderType === "all-templates-pass" ? (
                      <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                        Pass Unlocked Above
                      </span>
                    ) : order.downloadUrl ? (
                      <a
                        href={order.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold inline-flex items-center gap-1.5 no-underline"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-400" />
                        <span>Download Source</span>
                      </a>
                    ) : (
                      <a
                        href={getCompanyWhatsAppUrl(
                          `Hi PropGrower team, my order ${order.orderId} for "${order.productTitle}" is verified. Please share the download ZIP / GitHub invite.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold inline-flex items-center gap-1.5 no-underline"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-400" />
                        <span>Get Download Link</span>
                      </a>
                    )
                  ) : order.status === "pending" ? (
                    <a
                      href={getCompanyWhatsAppUrl(
                        `Hi PropGrower team, please verify my template order ${order.orderId} (TrxID: ${order.transactionId || ""}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3.5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-bold inline-flex items-center gap-1.5 no-underline"
                    >
                      <WhatsAppIcon />
                      <span>Fast-Track on WhatsApp</span>
                    </a>
                  ) : null}

                  {order.liveDemoUrl && (
                    <a
                      href={order.liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-semibold inline-flex items-center gap-1 no-underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Demo</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
