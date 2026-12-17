"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Camera,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  Video,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

interface AssignedLeadItem {
  leadRef: string;
  tenantName: string;
  tenantWhatsapp: string;
  notes?: string;
  outcome: "viewing_sent" | "not_closed" | "deal_closed";
  assignedAt: string;
  closedAt?: string;
}

interface CoordinatorListing {
  _id: string;
  listingCode: string;
  city: "doha" | "madeira" | "dubai";
  neighborhood: string;
  title: string;
  roomType: string;
  description?: string;
  features?: string[];
  images?: string[];
  videoUrl?: string;
  monthlyRent: number;
  currency: "QAR" | "EUR" | "AED" | "USD";
  commissionAgreed: string;
  commissionAmount: number;
  coordinatorShare70Amount: number;
  platformShare30Amount: number;
  settlementStatus: "pending" | "due_from_coordinator" | "settled";
  marketingStage:
    | "pending_review"
    | "marketing_organic"
    | "marketing_paid_ads"
    | "lead_filtered"
    | "viewing_assigned"
    | "deal_closed"
    | "archived";
  status: string;
  ownerName?: string;
  ownerWhatsapp?: string;
  matchedSeekerName?: string;
  matchedSeekerWhatsapp?: string;
  assignedLeads?: AssignedLeadItem[];
  notes?: string;
  createdAt?: string;
}

interface CoordinatorPayload {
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
  listings: CoordinatorListing[];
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

const CITY_HUB_OPTIONS = [
  { value: "doha", label: "Doha, Qatar (QAR)" },
  { value: "dubai", label: "Dubai, UAE (AED)" },
  { value: "madeira", label: "Madeira, Portugal (EUR)" },
];

const ROOM_TYPE_OPTIONS = [
  { value: "Private Furnished Room", label: "Private Furnished Room" },
  { value: "Master Bedroom (En-suite)", label: "Master Bedroom (En-suite)" },
  { value: "Executive Studio", label: "Executive Studio" },
  { value: "Executive Bedspace", label: "Executive Bedspace" },
  { value: "1BHK / 2BHK Unit", label: "1BHK / 2BHK Unit" },
];

const DOHA_FEATURE_PRESETS = [
  "Master Bedroom",
  "Attached Bathroom",
  "Furnished",
  "Metro Walking Distance",
  "High-Speed WiFi",
  "Kahramaa Included",
  "AC Included",
  "Balcony",
  "Shared Kitchen",
  "Dedicated Parking",
  "All Bills Included",
];

const STAGE_LABEL: Record<string, { label: string; badgeClass: string }> = {
  pending_review: {
    label: "Pending Review",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
  marketing_organic: {
    label: "Organic Marketing Live",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  marketing_paid_ads: {
    label: "Meta Paid Ads Running",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  lead_filtered: {
    label: "Filtered Lead Ready",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  viewing_assigned: {
    label: "Tenant Viewing Assigned",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  deal_closed: {
    label: "Deal Closed (70/30)",
    badgeClass: "bg-emerald-600 text-white border-emerald-700",
  },
  archived: {
    label: "Archived",
    badgeClass: "bg-stone-100 text-stone-500 border-stone-200",
  },
};

function cleanWaDigits(phone?: string): string {
  return String(phone || "").replace(/[^0-9]/g, "");
}

export function CoordinatorPortalSection() {
  const [data, setData] = useState<CoordinatorPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formOpen, setFormOpen] = useState(
    () => typeof window !== "undefined" && window.location.hash === "#submit-listing"
  );

  // Submission Form state
  const [city, setCity] = useState<"doha" | "madeira" | "dubai">("doha");
  const [neighborhood, setNeighborhood] = useState("");
  const [title, setTitle] = useState("");
  const [roomType, setRoomType] = useState("Private Furnished Room");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [currency, setCurrency] = useState<"QAR" | "EUR" | "AED">("QAR");
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([
    "Furnished",
    "High-Speed WiFi",
    "All Bills Included",
  ]);
  const [customFeature, setCustomFeature] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Deal closure modal/inline state
  const [closingId, setClosingId] = useState<string | null>(null);
  const [closingLeadRef, setClosingLeadRef] = useState<string | null>(null);
  const [closingCommAmount, setClosingCommAmount] = useState("");
  const [savingClose, setSavingClose] = useState(false);

  const handleLeadOutcome = async (
    listingId: string,
    leadRef: string,
    outcome: "not_closed" | "deal_closed",
    commAmount?: number
  ) => {
    setSavingClose(true);
    try {
      const res = await fetch("/api/coordinator/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: listingId,
          action: "updateLeadOutcome",
          leadRef,
          outcome,
          commissionAmount: commAmount,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Could not update lead status.");
        return;
      }
      toast.success(
        outcome === "not_closed"
          ? `Lead ${leadRef} marked Not Closed. Room remains open for next filtered tenant.`
          : `Booking Closed (${leadRef})! 70/30 commission recorded.`
      );
      setClosingId(null);
      setClosingLeadRef(null);
      setClosingCommAmount("");
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error("Failed to update lead outcome.");
    } finally {
      setSavingClose(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/coordinator/rooms", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: CoordinatorPayload | null) => {
        if (json) {
          setData(json);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [refreshKey]);

  const handleCityChange = (nextCity: "doha" | "madeira" | "dubai") => {
    setCity(nextCity);
    setCurrency(
      nextCity === "doha" ? "QAR" : nextCity === "madeira" ? "EUR" : "AED"
    );
  };

  const toggleFeature = (feat: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat]
    );
  };

  const addCustomFeature = () => {
    const cleaned = customFeature.trim();
    if (!cleaned) return;
    if (!selectedFeatures.includes(cleaned)) {
      setSelectedFeatures((prev) => [...prev, cleaned]);
    }
    setCustomFeature("");
  };

  const addImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setImages((prev) => [...prev, url]);
    setImageUrlInput("");
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/rooms/upload", {
          method: "POST",
          body: form,
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json?.error || `Failed to upload ${file.name}`);
          continue;
        }
        if (json?.url) {
          setImages((prev) => [...prev, json.url]);
        }
      }
      toast.success("Room photo(s) attached!");
    } catch {
      toast.error("Photo upload failed. You can paste hosted image links instead.");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !neighborhood.trim() || !monthlyRent) {
      toast.error("Please complete Room Title, Area & Monthly Rent.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/coordinator/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city,
          neighborhood,
          title,
          roomType,
          monthlyRent: Number(monthlyRent),
          currency,
          features: selectedFeatures,
          images,
          videoUrl,
          description,
          ownerName,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Failed to submit room listing.");
        return;
      }
      toast.success(json.message || "Field room listing submitted!");
      setTitle("");
      setNeighborhood("");
      setMonthlyRent("");
      setImages([]);
      setVideoUrl("");
      setDescription("");
      setOwnerName("");
      setFormOpen(false);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error("Network error submitting listing.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDealClosed = async (listing: CoordinatorListing) => {
    const amount = Number(closingCommAmount);
    if (!amount || amount <= 0) {
      toast.error("Enter the total commission received from owner.");
      return;
    }
    setSavingClose(true);
    try {
      const res = await fetch("/api/coordinator/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: listing._id,
          markDealClosed: true,
          commissionAmount: amount,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Could not mark deal closed.");
        return;
      }
      toast.success(
        `Deal closed! Your 70% share is ${Math.round(amount * 0.7).toLocaleString()} ${listing.currency}, PropGrower 30% due is ${(amount - Math.round(amount * 0.7)).toLocaleString()} ${listing.currency}.`
      );
      setClosingId(null);
      setClosingCommAmount("");
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error("Failed to record deal close.");
    } finally {
      setSavingClose(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-8 flex items-center justify-center gap-3 text-sm text-stone-500">
        <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
        <span>Loading Coordinator Field Workspace...</span>
      </div>
    );
  }

  if (!data?.authenticated) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 text-center space-y-4">
        <Badge className="bg-amber-500/10 text-amber-800 border border-amber-500/30 font-mono text-[11px] uppercase rounded-[4px]">
          Field Coordinator Workspace
        </Badge>
        <h3 className="text-xl font-bold text-stone-900">
          Sign in to Submit Doha / Territory Room Listings
        </h3>
        <p className="text-xs sm:text-sm text-stone-600 max-w-lg mx-auto">
          Active field coordinators submit room photos, video walkthroughs, rent, features, and receive pre-filtered WhatsApp tenant viewings under the 70/30 split.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/login?callbackUrl=%2Fdashboard%3Ftab%3Dcoordinator">
            <Button className="bg-stone-950 hover:bg-stone-800 text-white font-bold text-xs px-5 h-10 rounded-xl cursor-pointer">
              Coordinator Sign In
            </Button>
          </Link>
          <Link href="/coordinators/doha">
            <Button
              variant="outline"
              className="border-stone-300 text-stone-800 text-xs px-5 h-10 rounded-xl cursor-pointer"
            >
              Apply for Doha Territory
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!data.isCoordinator) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge className="bg-amber-500/10 text-amber-800 border border-amber-500/30 font-mono text-[11px] uppercase rounded-[4px]">
              {data.partnerInfo?.status === "pending_review"
                ? "Application Under Review"
                : "Coordinator Access Not Enabled"}
            </Badge>
            <h3 className="text-lg sm:text-xl font-bold text-stone-900">
              {data.partnerInfo?.status === "pending_review"
                ? "Your Coordinator Partner Application Is Pending Review"
                : "Become a Territory Coordinator (70% / 30% Split)"}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
              Once approved by our team (or upgraded in Admin RBAC), you can upload room photos, videos, rent, and features directly here. We market them organically & with Meta Ads, filter serious tenants, and send them directly to your WhatsApp for viewing & deal closure.
            </p>
          </div>
          <Link href="/coordinators/doha" className="shrink-0">
            <Button className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs h-10 px-5 rounded-xl cursor-pointer">
              View Doha Coordinator Program
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const summary = data.summary || {
    totalSubmitted: 0,
    inMarketing: 0,
    viewingsAssigned: 0,
    dealsClosed: 0,
    totalCommission: 0,
    coordinatorShare70: 0,
    platformShare30: 0,
    platformDue30: 0,
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Compact Coordinator Bar */}
      <div className="bg-white rounded-xl px-4 py-3 border border-stone-200/90 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[11px] rounded-[4px] flex items-center gap-1.5">
            <CheckCircle2 className="w-3 h-3" />
            Verified • {data.partnerInfo?.agreedSplit || "70/30"} Split
          </Badge>
          <span className="text-xs font-semibold text-stone-800">
            Field Scouting & Tenant Handoff
          </span>
          <span className="text-xs font-mono text-stone-400">•</span>
          <span className="text-xs font-mono text-amber-700 font-semibold">
            {data.partnerInfo?.territory || "Qatar (Doha & Lusail)"}
          </span>
        </div>

        <Button
          size="sm"
          onClick={() => setFormOpen(true)}
          className="bg-stone-950 hover:bg-stone-800 text-white font-bold text-xs h-8.5 px-3.5 rounded-lg shrink-0 cursor-pointer w-full sm:w-auto justify-center"
        >
          <Plus className="w-3.5 h-3.5 mr-1 text-amber-400" />
          Submit New Room
        </Button>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-stone-200 shadow-xs text-center flex flex-col items-center justify-center">
          <div className="text-[11px] sm:text-xs font-semibold text-stone-500">Submitted Rooms</div>
          <div className="mt-1 text-xl sm:text-2xl font-extrabold text-stone-900">
            {summary.totalSubmitted}
          </div>
          <div className="text-[10px] sm:text-[11px] text-stone-500 mt-0.5">
            {summary.inMarketing} actively promoted
          </div>
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-stone-200 shadow-xs text-center flex flex-col items-center justify-center">
          <div className="text-[11px] sm:text-xs font-semibold text-stone-500">Viewings Dispatched</div>
          <div className="mt-1 text-xl sm:text-2xl font-extrabold text-emerald-700">
            {summary.viewingsAssigned}
          </div>
          <div className="text-[10px] sm:text-[11px] text-stone-500 mt-0.5">
            Pre-filtered serious tenants
          </div>
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-stone-200 shadow-xs text-center flex flex-col items-center justify-center">
          <div className="text-[11px] sm:text-xs font-semibold text-stone-500">Your 70% Share</div>
          <div className="mt-1 text-xl sm:text-2xl font-extrabold text-amber-700">
            {summary.coordinatorShare70.toLocaleString()}
          </div>
          <div className="text-[10px] sm:text-[11px] text-stone-500 mt-0.5">
            {summary.dealsClosed} deal(s) closed
          </div>
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-stone-200 shadow-xs text-center flex flex-col items-center justify-center">
          <div className="text-[11px] sm:text-xs font-semibold text-stone-500">Platform 30% Due</div>
          <div className="mt-1 text-xl sm:text-2xl font-extrabold text-stone-900">
            {summary.platformDue30.toLocaleString()}
          </div>
          <div className="text-[10px] sm:text-[11px] text-stone-500 mt-0.5">
            Total 30% value: {summary.platformShare30.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Submission Dialog (Opens right in viewport on Mobile & Desktop) */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-2xl">
          <DialogHeader className="pb-2 border-b border-stone-100">
            <DialogTitle className="text-base sm:text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Submit Field-Scouted Room Listing
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-500">
              Upload photos, attach your walkthrough video link, rent & owner details for immediate marketing.
            </DialogDescription>
          </DialogHeader>

          <form
            id="submit-listing"
            onSubmit={handleCreateListing}
            className="space-y-4 pt-1"
          >

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                City Hub *
              </label>
              <Select
                items={CITY_HUB_OPTIONS}
                value={city}
                onValueChange={(val) => {
                  if (val === "doha" || val === "madeira" || val === "dubai") {
                    handleCityChange(val);
                  }
                }}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border border-stone-200 bg-stone-50/70 px-3 text-xs text-stone-900 focus:outline-none focus:border-amber-500 focus:bg-white">
                  <SelectValue placeholder="Select city hub" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-stone-200 text-stone-900 rounded-xl shadow-xl p-1 z-[120] w-(--anchor-width) max-w-[calc(100vw-32px)]">
                  {CITY_HUB_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs text-stone-700 font-medium rounded-lg px-3 py-2 cursor-pointer transition-colors hover:bg-amber-50 hover:text-stone-950 focus:bg-amber-50 data-[selected]:text-amber-800 data-[selected]:font-bold data-[selected]:bg-amber-500/15"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Area / Neighborhood *
              </label>
              <Input
                required
                placeholder="e.g. Al Mansoura / Najma / Old Airport"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="h-10 rounded-xl text-xs bg-stone-50/70 border-stone-200"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Room Type *
              </label>
              <Select
                items={ROOM_TYPE_OPTIONS}
                value={roomType}
                onValueChange={(val) => {
                  if (val) setRoomType(val);
                }}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border border-stone-200 bg-stone-50/70 px-3 text-xs text-stone-900 focus:outline-none focus:border-amber-500 focus:bg-white">
                  <SelectValue placeholder="Select room type" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-stone-200 text-stone-900 rounded-xl shadow-xl p-1 z-[120] w-(--anchor-width) max-w-[calc(100vw-32px)]">
                  {ROOM_TYPE_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs text-stone-700 font-medium rounded-lg px-3 py-2 cursor-pointer transition-colors hover:bg-amber-50 hover:text-stone-950 focus:bg-amber-50 data-[selected]:text-amber-800 data-[selected]:font-bold data-[selected]:bg-amber-500/15"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Room Listing Headline *
              </label>
              <Input
                required
                placeholder="e.g. Spacious Master Room Near Al Mansoura Metro with Balcony"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-10 rounded-xl text-xs bg-stone-50/70 border-stone-200"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Monthly Rent ({currency}) *
              </label>
              <Input
                required
                type="number"
                min={100}
                placeholder="e.g. 2400"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                className="h-10 rounded-xl text-xs bg-stone-50/70 border-stone-200"
              />
            </div>
          </div>

          {/* Features */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-700">
              Room Features & Utilities
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DOHA_FEATURE_PRESETS.map((feat) => {
                const active = selectedFeatures.includes(feat);
                return (
                  <button
                    key={feat}
                    type="button"
                    onClick={() => toggleFeature(feat)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-stone-900 text-white border-stone-900"
                        : "bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-400"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {feat}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 max-w-sm pt-1">
              <Input
                placeholder="Add custom feature..."
                value={customFeature}
                onChange={(e) => setCustomFeature(e.target.value)}
                className="h-8 text-xs rounded-lg bg-stone-50/70 border-stone-200"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addCustomFeature}
                className="h-8 text-xs rounded-lg cursor-pointer"
              >
                Add
              </Button>
            </div>
          </div>

          {/* Photos & Video */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 bg-stone-50/80 rounded-xl p-4 border border-stone-200/80">
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-amber-600" />
                Room Photos ({images.length} attached)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer">
                  {uploadingImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingImage ? "Uploading..." : "Upload Photos"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
                <div className="flex-1 min-w-[180px] flex gap-1.5">
                  <Input
                    placeholder="Or paste photo URL..."
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    className="h-8 text-xs rounded-lg bg-white border-stone-200"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addImageUrl}
                    className="h-8 text-xs rounded-lg cursor-pointer"
                  >
                    + URL
                  </Button>
                </div>
              </div>

              {images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {images.map((src, idx) => (
                    <div
                      key={`${src}-${idx}`}
                      className="relative w-16 h-16 rounded-lg overflow-hidden border border-stone-300 bg-white group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`Room ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-0.5 right-0.5 bg-stone-950/80 text-white rounded-full p-0.5 opacity-90 hover:bg-red-600 cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-amber-600" />
                Walkthrough Video Link (Google Drive / Loom / YouTube / MP4)
              </label>
              <Input
                placeholder="https://drive.google.com/... or https://youtu.be/..."
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="h-9 text-xs rounded-lg bg-white border-stone-200"
              />
              <p className="text-[11px] text-stone-500">
                Video walkthroughs convert 3x faster in our organic & Meta Ads campaigns.
              </p>
            </div>
          </div>

          {/* Full details + Owner & Coordinator WA */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Full Property Details & Viewing Availability
            </label>
            <textarea
              rows={3}
              placeholder="Building rules, nationality/gender preferences (if any), deposit terms, nearest landmark, best viewing times..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50/70 p-3 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Property Owner / Caretaker Reference{" "}
                <span className="text-stone-400 font-normal">(Optional — private tracking only)</span>
              </label>
              <Input
                placeholder="e.g. Tariq / Building 14 Caretaker (Optional)"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="h-10 rounded-xl text-xs bg-stone-50/70 border-stone-200"
              />
            </div>

            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3 flex items-start gap-2.5 text-[11px] text-emerald-950">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                <div className="font-bold">
                  100% Owner Contact Protection
                </div>
                <p className="text-emerald-900/90">
                  We never ask for the owner&apos;s WhatsApp or phone number. You keep full control of the owner relationship. Filtered tenants route directly to{" "}
                  {data.partnerInfo?.whatsapp ? (
                    <span className="font-mono font-bold">
                      your profile WhatsApp ({data.partnerInfo.whatsapp})
                    </span>
                  ) : (
                    <Link href="/dashboard/settings" className="underline font-semibold">
                      your profile WhatsApp
                    </Link>
                  )}
                  .
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormOpen(false)}
              className="w-full sm:w-auto h-10 px-5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold text-xs h-10 px-6 rounded-xl shadow-md cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Submitting Listing...
                </>
              ) : (
                "Submit Room Listing"
              )}
            </Button>
          </div>
        </form>
        </DialogContent>
      </Dialog>

      {/* Submitted Listings & Handoffs */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900">
              My Submitted Room Listings & Assigned Viewings
            </h3>
            <p className="text-xs text-stone-500">
              Track marketing stages and get instant WhatsApp handoffs when our team confirms a qualified tenant wants to visit.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="text-xs h-8 rounded-lg cursor-pointer w-fit"
          >
            Refresh List
          </Button>
        </div>

        {data.listings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-xs text-stone-500">
            No room listings submitted yet. Use the form above after scouting a vacant room in Doha!
          </div>
        ) : (
          <div className="space-y-4">
            {data.listings.map((item) => {
              const stageInfo =
                STAGE_LABEL[item.marketingStage] || STAGE_LABEL.pending_review;
              const tenantDigits = cleanWaDigits(item.matchedSeekerWhatsapp);
              const coordShare =
                item.coordinatorShare70Amount ||
                Math.round((item.commissionAmount || 0) * 0.7);
              const platShare =
                item.platformShare30Amount ||
                Math.max(0, (item.commissionAmount || 0) - coordShare);

              return (
                <div
                  key={item._id}
                  className="rounded-2xl border border-stone-200 p-4 sm:p-5 bg-stone-50/40 flex flex-col lg:flex-row gap-4 justify-between"
                >
                  <div className="flex gap-4">
                    {item.images && item.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="w-24 h-24 rounded-xl object-cover border border-stone-200 shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-xl bg-stone-200/70 flex flex-col items-center justify-center text-stone-400 text-[10px] shrink-0">
                        <Camera className="w-5 h-5 mb-1" />
                        No Photo
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(item.listingCode);
                            toast.success(`Copied Listing ID: ${item.listingCode}`);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-900 text-amber-400 font-mono text-[11px] font-bold hover:bg-stone-800 cursor-pointer"
                          title="Click to copy Listing ID"
                        >
                          <span>{item.listingCode}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                        <Badge
                          className={`text-[10px] font-semibold border rounded-[4px] ${stageInfo.badgeClass}`}
                        >
                          {stageInfo.label}
                        </Badge>
                        {item.images && item.images.length > 0 && (
                          <span className="text-[10px] text-stone-500 font-mono">
                            📷 {item.images.length}
                          </span>
                        )}
                        {item.videoUrl && (
                          <a
                            href={item.videoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-semibold hover:underline"
                          >
                            <Video className="w-3 h-3" /> Video Tour
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>

                      <h4 className="font-bold text-stone-900 text-sm sm:text-base">
                        {item.title}
                      </h4>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-600" />
                          {item.neighborhood} ({item.city.toUpperCase()})
                        </span>
                        <span className="font-bold text-stone-900">
                          {item.monthlyRent.toLocaleString()} {item.currency}/mo
                        </span>
                        <span className="text-stone-500">{item.roomType}</span>
                      </div>

                      {item.features && item.features.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {item.features.slice(0, 6).map((f) => (
                            <span
                              key={f}
                              className="px-2 py-0.5 bg-white border border-stone-200 rounded text-[10px] text-stone-600"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Side: Filtered Tenant Handoff & 70/30 Split */}
                  <div className="lg:w-88 shrink-0 flex flex-col justify-between gap-3 bg-white rounded-xl border border-stone-200 p-3.5">
                    {item.assignedLeads && item.assignedLeads.length > 0 ? (
                      <div className="space-y-2.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center justify-between">
                          <span>Dispatched Tenant Leads ({item.assignedLeads.length})</span>
                        </div>
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                          {item.assignedLeads.map((lead) => {
                            const lDigits = cleanWaDigits(lead.tenantWhatsapp);
                            return (
                              <div
                                key={lead.leadRef}
                                className="rounded-lg border border-stone-200 bg-stone-50/70 p-2.5 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[10px] font-bold text-stone-500">
                                    {lead.leadRef}
                                  </span>
                                  <Badge
                                    className={`text-[9px] rounded-[4px] border ${
                                      lead.outcome === "deal_closed"
                                        ? "bg-emerald-600 text-white border-emerald-700"
                                        : lead.outcome === "not_closed"
                                        ? "bg-stone-200 text-stone-600 border-stone-300"
                                        : "bg-amber-50 text-amber-800 border-amber-200"
                                    }`}
                                  >
                                    {lead.outcome === "deal_closed"
                                      ? "Booking Closed"
                                      : lead.outcome === "not_closed"
                                      ? "Ended (No Deal)"
                                      : "Viewing Sent"}
                                  </Badge>
                                </div>
                                <div className="text-xs font-bold text-stone-900">
                                  {lead.tenantName}
                                </div>
                                <div className="text-[11px] font-mono text-stone-600">
                                  {lead.tenantWhatsapp}
                                </div>
                                {lDigits && lead.outcome === "viewing_sent" && (
                                  <a
                                    href={`https://wa.me/${lDigits}?text=${encodeURIComponent(
                                      `Assalamu Alaikum ${lead.tenantName}, I am your PropGrower coordinator for ${item.listingCode} ("${item.title}" in ${item.neighborhood}). When would you like to view the room?`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center w-full gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] h-7 rounded-md"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    Chat Tenant on WhatsApp
                                  </a>
                                )}
                                {lead.outcome === "viewing_sent" && (
                                  <div className="flex gap-1.5 pt-0.5">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={savingClose}
                                      onClick={() =>
                                        handleLeadOutcome(
                                          item._id,
                                          lead.leadRef,
                                          "not_closed"
                                        )
                                      }
                                      className="flex-1 h-7 text-[10px] rounded-md border-stone-300 text-stone-700 hover:bg-stone-100 cursor-pointer"
                                    >
                                      <XCircle className="w-3 h-3 mr-1 text-stone-500" />
                                      Not Closed
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => {
                                        setClosingId(item._id);
                                        setClosingLeadRef(lead.leadRef);
                                      }}
                                      className="flex-1 h-7 text-[10px] rounded-md bg-stone-900 hover:bg-stone-800 text-white cursor-pointer"
                                    >
                                      Closed (30%)
                                    </Button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : item.matchedSeekerName ? (
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                          Filtered Tenant Assigned
                        </div>
                        <div className="text-xs font-bold text-stone-900">
                          {item.matchedSeekerName}
                        </div>
                        <div className="text-xs font-mono text-stone-600">
                          {item.matchedSeekerWhatsapp || "No WA provided"}
                        </div>
                        {tenantDigits && (
                          <a
                            href={`https://wa.me/${tenantDigits}?text=${encodeURIComponent(
                              `Assalamu Alaikum ${item.matchedSeekerName}, I am your PropGrower Doha viewing coordinator for ${item.listingCode} ("${item.title}" in ${item.neighborhood}). When would you like to inspect the room?`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center w-full gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-8 rounded-lg"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Chat Tenant on WhatsApp
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-stone-500">
                        Marketing & tenant screening in progress for{" "}
                        <span className="font-mono font-semibold text-stone-700">
                          {item.listingCode}
                        </span>
                        . Qualified viewers appear here automatically.
                      </div>
                    )}

                    {/* 70/30 Settlement & Close Button */}
                    <div className="pt-2.5 border-t border-stone-100 space-y-2">
                      {item.marketingStage === "deal_closed" || item.commissionAmount > 0 ? (
                        <div className="text-[11px] space-y-1">
                          <div className="flex justify-between">
                            <span className="text-stone-500">Total Owner Fee:</span>
                            <span className="font-bold text-stone-900">
                              {item.commissionAmount.toLocaleString()} {item.currency}
                            </span>
                          </div>
                          <div className="flex justify-between text-amber-700 font-semibold">
                            <span>Your 70% Share:</span>
                            <span>
                              {coordShare.toLocaleString()} {item.currency}
                            </span>
                          </div>
                          <div className="flex justify-between text-stone-700 font-semibold">
                            <span>PropGrower 30%:</span>
                            <span>
                              {platShare.toLocaleString()} {item.currency} (
                              {item.settlementStatus === "settled"
                                ? "Settled"
                                : "Due"}
                              )
                            </span>
                          </div>
                        </div>
                      ) : closingId === item._id ? (
                        <div className="space-y-2">
                          <Input
                            type="number"
                            placeholder={`Owner fee received (${item.currency})`}
                            value={closingCommAmount}
                            onChange={(e) => setClosingCommAmount(e.target.value)}
                            className="h-8 text-xs rounded-lg"
                          />
                          <div className="flex gap-1.5">
                            <Button
                              size="sm"
                              disabled={savingClose}
                              onClick={() => {
                                if (closingLeadRef) {
                                  const amt = Number(closingCommAmount);
                                  if (!amt || amt <= 0) {
                                    toast.error("Enter total commission received from owner.");
                                    return;
                                  }
                                  handleLeadOutcome(
                                    item._id,
                                    closingLeadRef,
                                    "deal_closed",
                                    amt
                                  );
                                } else {
                                  handleConfirmDealClosed(item);
                                }
                              }}
                              className="flex-1 h-7 text-[11px] bg-stone-900 text-white rounded-lg cursor-pointer"
                            >
                              {savingClose ? "Saving..." : "Confirm 70/30"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setClosingId(null);
                                setClosingLeadRef(null);
                              }}
                              className="h-7 text-[11px] rounded-lg cursor-pointer"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setClosingId(item._id);
                            setClosingLeadRef(null);
                          }}
                          className="w-full h-8 text-xs border-amber-300 text-amber-800 hover:bg-amber-50 rounded-lg cursor-pointer"
                        >
                          <Wallet className="w-3.5 h-3.5 mr-1.5" />
                          Report Deal Closed (70/30)
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
