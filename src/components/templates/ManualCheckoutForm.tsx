"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getCompanyWhatsAppUrl } from "@/data/contact";
import { WhatsAppIcon } from "@/socialCustomSVGIcon/SocialCustomSVGIcon";
import type { TemplatePaymentMethod } from "@/models/TemplateOrder";

type PaymentKey = "bkash" | "nagad" | "rocket";

interface PaymentMethodMeta {
  key: PaymentKey;
  apiValue: TemplatePaymentMethod;
  label: string;
  logo: string;
  number: string;
  accountType: string;
  accentBorder: string;
  accentBg: string;
}

export interface ManualCheckoutFormProps {
  mode: "single" | "all-pass";
  productSlug?: string;
  productTitle: string;
  amountBDT: number;
  amountUSD: number;
  bkashNumber?: string;
  nagadNumber?: string;
  rocketNumber?: string;
  submitLabel?: string;
}

const DEFAULT_PERSONAL_NUMBER = "01742413416";

export default function ManualCheckoutForm({
  mode,
  productSlug,
  productTitle,
  amountBDT,
  amountUSD,
  bkashNumber,
  nagadNumber,
  rocketNumber,
  submitLabel = "Complete Order",
}: ManualCheckoutFormProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentKey>("bkash");
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successOrderId, setSuccessOrderId] = useState<string | null>(null);
  const [submittedTxId, setSubmittedTxId] = useState<string>("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentNumber, setPaymentNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");

  const methods: Record<PaymentKey, PaymentMethodMeta> = {
    bkash: {
      key: "bkash",
      apiValue: "manual-bkash",
      label: "bKash",
      logo: "/payment-method-logo/bkash.svg",
      number: bkashNumber || DEFAULT_PERSONAL_NUMBER,
      accountType: "Personal (Send Money)",
      accentBorder: "border-pink-500 ring-2 ring-pink-500/20",
      accentBg: "bg-pink-50/70",
    },
    nagad: {
      key: "nagad",
      apiValue: "manual-nagad",
      label: "Nagad",
      logo: "/payment-method-logo/nagad.svg",
      number: nagadNumber || DEFAULT_PERSONAL_NUMBER,
      accountType: "Personal (Send Money)",
      accentBorder: "border-orange-500 ring-2 ring-orange-500/20",
      accentBg: "bg-orange-50/70",
    },
    rocket: {
      key: "rocket",
      apiValue: "manual-rocket",
      label: "Rocket",
      logo: "/payment-method-logo/rocket.png",
      number: rocketNumber || DEFAULT_PERSONAL_NUMBER,
      accountType: "Personal (Send Money)",
      accentBorder: "border-purple-600 ring-2 ring-purple-600/20",
      accentBg: "bg-purple-50/70",
    },
  };

  const activeMethod = methods[selectedMethod];

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(activeMethod.number);
      setCopiedNumber(true);
      toast.success(`${activeMethod.label} number copied!`);
      setTimeout(() => setCopiedNumber(false), 2000);
    } catch {
      toast.error("Unable to copy automatically. Please copy manually.");
    }
  };

  const handleCopyOrderId = async () => {
    if (!successOrderId) return;
    try {
      await navigator.clipboard.writeText(successOrderId);
      setCopiedOrderId(true);
      toast.success("Order ID copied!");
      setTimeout(() => setCopiedOrderId(false), 2000);
    } catch {
      toast.error("Could not copy Order ID.");
    }
  };

  const validate = (): string | null => {
    if (name.trim().length < 2) {
      return "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Please enter a valid email address for delivery.";
    }
    const cleanPhone = phone.trim().replace(/[\s()-]/g, "");
    if (!/^(\+?[0-9]{7,15}|01[0-9]{9})$/.test(cleanPhone)) {
      return "Please enter a valid WhatsApp or contact phone number (e.g. 017XXXXXXXX).";
    }
    const cleanPayNum = paymentNumber.trim().replace(/[\s-]/g, "");
    if (!/^01[0-9]{9}$/.test(cleanPayNum)) {
      return "Sender bKash/Nagad/Rocket number must be 11 digits (e.g. 01712345678).";
    }
    if (transactionId.trim().length < 4) {
      return "Please enter your valid Transaction ID (TrxID).";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      toast.error(validationError);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/templates/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isTemplatesPass: mode === "all-pass",
          productSlug: mode === "single" ? productSlug : undefined,
          paymentMethod: activeMethod.apiValue,
          currency: "BDT",
          manualPaymentInfo: {
            paymentNumber: paymentNumber.trim(),
            transactionId: transactionId.trim().toUpperCase(),
            accountType: "Personal",
          },
          customerInfo: {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const msg = data.error || "Failed to place order. Please try again.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      setSubmittedTxId(transactionId.trim().toUpperCase());
      setSuccessOrderId(data.orderId);
      toast.success("Order submitted successfully!");
    } catch {
      const msg = "Network error while submitting your order. Please try again.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const whatsappVerificationUrl = getCompanyWhatsAppUrl(
    `Hi PropGrower team, I just submitted an order for "${productTitle}".\nOrder ID: ${successOrderId || "Pending"}\nPayment Method: ${activeMethod.label}\nAmount: Tk ${amountBDT.toLocaleString()} ($${amountUSD} USD)\nTrxID: ${submittedTxId || transactionId.trim().toUpperCase()}\nDelivery Email: ${email.trim()}`
  );

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Select Payment Method */}
        <div>
          <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <span>Select Mobile Banking Method</span>
          </h3>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {(Object.keys(methods) as PaymentKey[]).map((key) => {
              const item = methods[key];
              const isSelected = selectedMethod === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedMethod(key)}
                  className={`relative rounded-xl border p-3 sm:p-3.5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                    isSelected
                      ? `${item.accentBorder} ${item.accentBg} shadow-xs`
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                  <Image
                    src={item.logo}
                    alt={item.label}
                    width={52}
                    height={28}
                    className="h-7 w-auto object-contain"
                  />
                  <span className="text-xs font-bold text-gray-800">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Payment Instructions */}
        <div>
          <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <span>Send Payment to This Number</span>
          </h3>

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-blue-200/70">
              <div className="flex items-center gap-2">
                <Image
                  src={activeMethod.logo}
                  alt={activeMethod.label}
                  width={36}
                  height={20}
                  className="h-5 w-auto object-contain"
                />
                <span className="text-xs sm:text-sm font-bold text-gray-900">
                  {activeMethod.label} {activeMethod.accountType}
                </span>
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-blue-700 bg-white px-2.5 py-1 rounded-lg border border-blue-200">
                Send Tk {amountBDT.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 bg-white rounded-lg border border-gray-200 px-3.5 py-2.5">
              <div>
                <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider m-0">
                  {activeMethod.label} Number
                </p>
                <p className="text-lg sm:text-xl font-mono font-black text-gray-900 tracking-wide m-0">
                  {activeMethod.number}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyNumber}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer shrink-0"
              >
                {copiedNumber ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedNumber ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <ol className="text-xs text-gray-600 space-y-1 pl-4 m-0 list-decimal leading-relaxed">
              <li>
                Open your <strong>{activeMethod.label} App</strong> and select{" "}
                <strong>Send Money</strong>.
              </li>
              <li>
                Send exactly{" "}
                <strong className="text-gray-900">
                  Tk {amountBDT.toLocaleString()}
                </strong>{" "}
                to <strong className="font-mono">{activeMethod.number}</strong>.
              </li>
              <li>
                Enter the <strong>Transaction ID (TrxID)</strong> and sender
                number below to receive instant confirmation.
              </li>
            </ol>
          </div>
        </div>

        {/* Step 3: Delivery & Transaction Details */}
        <div>
          <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <span>Your Delivery & Transaction Details</span>
          </h3>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor={`${mode}-name`}
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id={`${mode}-name`}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Arif Hasan"
                className="w-full h-10 px-3.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${mode}-email`}
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  Delivery Email <span className="text-red-500">*</span>
                </label>
                <input
                  id={`${mode}-email`}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor={`${mode}-phone`}
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  WhatsApp / Contact Phone <span className="text-red-500">*</span>
                </label>
                <input
                  id={`${mode}-phone`}
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full h-10 px-3.5 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor={`${mode}-paynum`}
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  Sender {activeMethod.label} Number{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  id={`${mode}-paynum`}
                  type="tel"
                  required
                  value={paymentNumber}
                  onChange={(e) => setPaymentNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-mono text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor={`${mode}-trxid`}
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  Transaction ID (TrxID) <span className="text-red-500">*</span>
                </label>
                <input
                  id={`${mode}-trxid`}
                  type="text"
                  required
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. 9HG6T5R4E2"
                  className="w-full h-10 px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-mono uppercase text-gray-900 placeholder:text-gray-400 placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`w-full h-12 rounded-xl font-bold text-sm sm:text-base text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            mode === "all-pass"
              ? "bg-amber-600 hover:bg-amber-700 shadow-amber-500/20"
              : "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20"
          }`}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              <span>Submitting Order...</span>
            </>
          ) : (
            <>
              <Lock size={16} />
              <span>
                {submitLabel} • Tk {amountBDT.toLocaleString()}
              </span>
              <ArrowRight size={16} />
            </>
          )}
        </button>

        <div className="flex items-center justify-center gap-4 text-[11px] text-gray-500">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={13} className="text-emerald-600" />
            Manual Verification (15–60 min)
          </span>
          <span className="inline-flex items-center gap-1">
            <CreditCard size={13} className="text-blue-600" />
            Payoneer / Card via WhatsApp
          </span>
        </div>
      </form>

      {/* Success Modal */}
      {successOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl bg-white border border-gray-200 p-6 sm:p-7 shadow-2xl space-y-5">
            <button
              type="button"
              onClick={() => setSuccessOrderId(null)}
              aria-label="Close modal"
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-xl font-black text-gray-900 m-0">
                Order Received!
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 m-0 leading-relaxed">
                Thank you, <strong>{name}</strong>. We received your{" "}
                <strong>{activeMethod.label}</strong> payment details for{" "}
                <strong>{productTitle}</strong>.
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-slate-50 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-500">
                  Order Reference ID
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  {copiedOrderId ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedOrderId ? "Copied" : "Copy ID"}</span>
                </button>
              </div>
              <div className="font-mono text-base font-black text-gray-900 select-all">
                {successOrderId}
              </div>
              <p className="text-[11px] text-gray-500 m-0">
                Download links & access instructions will be sent to{" "}
                <strong className="text-gray-700">{email}</strong> once verified
                (typically 15–60 minutes).
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                href={whatsappVerificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors no-underline"
              >
                <WhatsAppIcon />
                <span>Send Order ID on WhatsApp for Fast Delivery</span>
              </a>

              <Link
                href="/templates"
                className="w-full h-10 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 no-underline transition-colors"
              >
                <Sparkles size={14} className="text-blue-600" />
                <span>Browse More Website Templates</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
