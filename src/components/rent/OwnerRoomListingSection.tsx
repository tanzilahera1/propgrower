"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getCompanyWhatsAppUrl } from "@/data/contact";
import { WhatsAppIcon } from "@/socialCustomSVGIcon/SocialCustomSVGIcon";

const OWNER_CITY_OPTIONS = [
  { value: "doha", label: "Doha (Qatar - QAR)" },
  { value: "madeira", label: "Madeira (Portugal - EUR)" },
  { value: "dubai", label: "Dubai (UAE - AED)" },
];

const OWNER_ROOM_TYPE_OPTIONS = [
  { value: "Master Bedroom", label: "Master Bedroom" },
  { value: "Private Room", label: "Private Room" },
  { value: "Studio", label: "Studio" },
  { value: "Partition", label: "Partition" },
  { value: "Bedspace", label: "Bedspace" },
];

interface PublicRoomItem {
  _id: string;
  listingCode: string;
  city: "doha" | "madeira" | "dubai";
  neighborhood: string;
  title: string;
  roomType: string;
  monthlyRent: number;
  currency: string;
}

export default function OwnerRoomListingSection() {
  const [rooms, setRooms] = useState<PublicRoomItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const [city, setCity] = useState<"doha" | "madeira" | "dubai">("doha");
  const [neighborhood, setNeighborhood] = useState("");
  const [title, setTitle] = useState("");
  const [roomType, setRoomType] = useState("Master Bedroom");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerWhatsapp, setOwnerWhatsapp] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/rooms")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.listings)) {
          setRooms(data.listings);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const currencyForCity =
    city === "doha" ? "QAR" : city === "madeira" ? "EUR" : "AED";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city,
          neighborhood,
          title,
          roomType,
          monthlyRent: Number(monthlyRent),
          currency: currencyForCity,
          ownerName,
          ownerEmail,
          ownerWhatsapp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit room listing.");
      }
      setSubmittedCode(data.listingCode);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not submit listing."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Owner Inventory (if verified rooms exist) */}
      {rooms.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-black text-stone-900 m-0">
                Available Owner Rooms
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 m-0">
                Direct verified rooms ready for viewing — contact our concierge to match instantly.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.slice(0, 6).map((rm) => (
              <div
                key={rm._id}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 uppercase">
                      {rm.city}
                    </span>
                    <span className="font-mono text-[11px] text-stone-500">
                      {rm.listingCode}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-stone-900 m-0">
                    {rm.title}
                  </h4>
                  <p className="text-xs text-stone-600 flex items-center gap-1 m-0">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span>
                      {rm.neighborhood} • {rm.roomType}
                    </span>
                  </p>
                </div>

                <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between gap-2">
                  <span className="font-mono font-black text-sm text-stone-900">
                    {rm.monthlyRent.toLocaleString()} {rm.currency}/mo
                  </span>
                  <a
                    href={getCompanyWhatsAppUrl(
                      `Hi PropGrower team, I want to book a viewing for room ${rm.listingCode} (${rm.title} in ${rm.neighborhood}, ${rm.city.toUpperCase()}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-bold inline-flex items-center gap-1.5 no-underline"
                  >
                    <WhatsAppIcon />
                    <span>Inquire</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Property Owner CTA Box */}
      <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-white to-stone-50 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>For Property Owners (Doha Launch Priority)</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-stone-900 m-0">
            Have a Vacant Room, Partition, or Bedspace to Rent?
          </h3>
          <p className="text-xs sm:text-sm text-stone-600 m-0 leading-relaxed">
            List your room in <strong>Doha</strong>, Madeira, or Dubai with zero upfront advertising cost. We match verified tenants directly to you and charge a transparent commission only when your room gets rented.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setSubmittedCode(null);
            setErrorMsg(null);
            setModalOpen(true);
          }}
          className="h-11 px-5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs sm:text-sm shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 mr-1.5 text-amber-400" />
          <span>List Your Room Now</span>
        </Button>
      </div>

      {/* Owner Listing Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-2xl bg-white border border-stone-200 p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {submittedCode ? (
              <div className="text-center space-y-4 py-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-black text-stone-900 m-0">
                  Room Listing Submitted!
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 m-0">
                  Your listing reference is{" "}
                  <strong className="font-mono text-stone-900">
                    {submittedCode}
                  </strong>
                  . Our Doha operations coordinator will verify details on WhatsApp shortly.
                </p>
                <a
                  href={getCompanyWhatsAppUrl(
                    `Hi PropGrower team, I just listed my room (${submittedCode}: ${title} in ${neighborhood}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 no-underline"
                >
                  <WhatsAppIcon />
                  <span>Send Photos on WhatsApp for Faster Matching</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h3 className="text-lg font-black text-stone-900 m-0">
                    List Your Room for Tenant Matching
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5 mb-0">
                    Zero listing fees — commission applies only after confirmed tenant placement.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      City Hub *
                    </label>
                    <Select
                      items={OWNER_CITY_OPTIONS}
                      value={city}
                      onValueChange={(val) => {
                        if (val === "doha" || val === "madeira" || val === "dubai") {
                          setCity(val);
                        }
                      }}
                    >
                      <SelectTrigger className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm text-stone-900">
                        <SelectValue placeholder="Select city" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-stone-200 text-stone-900 rounded-xl shadow-xl p-1 z-[110] w-(--anchor-width) max-w-[calc(100vw-32px)]">
                        {OWNER_CITY_OPTIONS.map((opt) => (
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
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      placeholder="e.g. Najma, Al Sadd"
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Room Title *
                  </label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Private Furnished Room near Metro"
                    className="h-10 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Room Type *
                    </label>
                    <Select
                      items={OWNER_ROOM_TYPE_OPTIONS}
                      value={roomType}
                      onValueChange={(val) => {
                        if (val) setRoomType(val);
                      }}
                    >
                      <SelectTrigger className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm text-stone-900">
                        <SelectValue placeholder="Select room type" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-stone-200 text-stone-900 rounded-xl shadow-xl p-1 z-[110] w-(--anchor-width) max-w-[calc(100vw-32px)]">
                        {OWNER_ROOM_TYPE_OPTIONS.map((opt) => (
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
                      Monthly Rent ({currencyForCity}) *
                    </label>
                    <Input
                      type="number"
                      required
                      min={100}
                      value={monthlyRent}
                      onChange={(e) => setMonthlyRent(e.target.value)}
                      placeholder="e.g. 2200"
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Your Name *
                    </label>
                    <Input
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Owner Name"
                      className="h-10 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      WhatsApp *
                    </label>
                    <Input
                      required
                      value={ownerWhatsapp}
                      onChange={(e) => setOwnerWhatsapp(e.target.value)}
                      placeholder="+974..."
                      className="h-10 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Email (Optional)
                    </label>
                    <Input
                      type="email"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs text-red-600 m-0">{errorMsg}</p>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm cursor-pointer"
                >
                  {submitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting...
                    </span>
                  ) : (
                    "Submit Room Listing"
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
