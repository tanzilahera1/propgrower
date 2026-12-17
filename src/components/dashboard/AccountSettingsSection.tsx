"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Check,
  Code2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { formatUserRole } from "@/types/enums";

const DASHBOARD_TERRITORY_OPTIONS = [
  { value: "Doha, Qatar", label: "Doha & Lusail (Qatar)" },
  { value: "Dubai, UAE", label: "Dubai Downtown & Marina (UAE)" },
  { value: "Madeira, Portugal", label: "Madeira (Portugal / EU)" },
  { value: "Miami Tier-1 Hub", label: "Miami Tier-1 Hub (USA)" },
  { value: "London Commuter Ring", label: "London & Commuter Ring (UK)" },
  { value: "Global Portfolio", label: "Global Multi-Asset Portfolio" },
];

interface AccountSettingsSectionProps {
  isStaff?: boolean;
  onPasswordConfigured?: () => void;
}

export function AccountSettingsSection({
  isStaff = false,
  onPasswordConfigured,
}: AccountSettingsSectionProps) {
  const { data: session } = useSession();
  const displayRole = formatUserRole(session?.user?.role);

  const [profileName, setProfileName] = useState(session?.user?.name || "");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileTerritory, setProfileTerritory] = useState("Doha, Qatar");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [hasAccountPassword, setHasAccountPassword] = useState<boolean>(
    Boolean(session?.user?.hasPassword)
  );
  const [profileLoaded, setProfileLoaded] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    const controller = new AbortController();
    fetch("/api/user/profile", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data?.user) {
          if (data.user.fullname || session.user?.name) {
            setProfileName(data.user.fullname || session.user?.name || "");
          }
          if (data.user.mobile) setProfilePhone(data.user.mobile);
          if (data.user.territories?.length > 0) {
            setProfileTerritory(data.user.territories[0]);
          }
          if (typeof data.user.hasPassword === "boolean") {
            setHasAccountPassword(data.user.hasPassword);
          }
        }
      })
      .catch(() => {})
      .finally(() => setProfileLoaded(true));
    return () => controller.abort();
  }, [session]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      toast.error("Full name cannot be empty.");
      return;
    }
    setIsUpdatingProfile(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullname: profileName,
          mobile: profilePhone,
          territories: [profileTerritory],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update profile.");
      toast.success("Profile details updated successfully.");
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || "Error updating profile.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    setIsUpdatingPassword(true);
    try {
      const res = await fetch("/api/user/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update password.");
      toast.success(data.message || "Password updated successfully.");
      setHasAccountPassword(true);
      onPasswordConfigured?.();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || "Error updating password.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      {/* Account Overview Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-stone-900 text-amber-400 font-extrabold text-xl flex items-center justify-center shrink-0 border border-amber-500/40 relative overflow-hidden shadow-sm">
            {session?.user?.image ? (
              <Image
                src={session.user.image}
                alt={session.user.name || "User"}
                fill
                sizes="56px"
                className="object-cover"
                unoptimized
              />
            ) : (
              <span>
                {profileName
                  ? profileName.charAt(0).toUpperCase()
                  : session?.user?.name
                  ? session.user.name.charAt(0).toUpperCase()
                  : "U"}
              </span>
            )}
            <span className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-stone-900" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">
                {profileName || session?.user?.name || "Authenticated Member"}
              </h2>
              <span className="px-2 py-0.5 rounded-[4px] bg-stone-900 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-wider">
                {displayRole}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Active
              </span>
            </div>
            <p className="text-xs text-stone-500 font-mono mt-0.5">
              {session?.user?.email} • Territory: {profileTerritory}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-center">
          <div className="px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-left">
            <div className="text-[10px] font-mono uppercase text-stone-400 font-bold">
              Password Security
            </div>
            <div className="text-xs font-bold text-stone-800 flex items-center gap-1.5 mt-0.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  !profileLoaded
                    ? "bg-stone-300"
                    : hasAccountPassword
                    ? "bg-emerald-500"
                    : "bg-amber-500 animate-pulse"
                }`}
              />
              <span>
                {!profileLoaded
                  ? "Checking..."
                  : hasAccountPassword
                  ? "Password Configured"
                  : "No Password Set"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form 1: Profile & WhatsApp Dispatch */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-800 flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4 text-amber-700" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Personal & WhatsApp Contact
              </h3>
              <p className="text-[11px] text-stone-500">
                Update your contact details and primary real estate market territory.
              </p>
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700">
                Full Legal / Professional Name
              </label>
              <Input
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="e.g. Alexander Wright"
                className="h-10 text-xs rounded-xl bg-stone-50/70 border-stone-200 focus:bg-white"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700">
                Email Address
              </label>
              <div className="relative">
                <Input
                  value={session?.user?.email || ""}
                  disabled
                  className="h-10 text-xs rounded-xl bg-stone-100/90 text-stone-600 border-stone-200 cursor-not-allowed font-mono pr-20"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  Verified
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700">
                WhatsApp Contact Number
              </label>
              <Input
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="+974 55xx xxxx"
                className="h-10 text-xs rounded-xl bg-stone-50/70 border-stone-200 focus:bg-white font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700">
                Primary Real Estate Market Territory
              </label>
              <Select
                items={DASHBOARD_TERRITORY_OPTIONS}
                value={profileTerritory}
                onValueChange={(val) => {
                  if (val) setProfileTerritory(val);
                }}
              >
                <SelectTrigger className="w-full h-10 rounded-xl border border-stone-200 bg-stone-50/70 px-3 text-xs text-stone-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20">
                  <SelectValue placeholder="Select primary territory" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-stone-200 text-stone-900 rounded-xl shadow-xl p-1 z-50 w-(--anchor-width) max-w-[calc(100vw-32px)]">
                  {DASHBOARD_TERRITORY_OPTIONS.map((opt) => (
                    <SelectItem
                      key={opt.value}
                      value={opt.value}
                      className="text-xs text-stone-700 font-medium rounded-lg px-3 py-2 cursor-pointer transition-colors duration-150 hover:bg-stone-100 hover:text-stone-950 focus:bg-stone-100 focus:text-stone-950 data-[selected]:text-amber-800 data-[selected]:font-bold data-[selected]:bg-amber-50"
                    >
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={isUpdatingProfile}
                className="w-full rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs h-10 cursor-pointer shadow-xs gap-1.5"
              >
                {isUpdatingProfile ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Contact Preferences</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>

        {/* Form 2: Password & Authentication Security */}
        <div
          id="password-security"
          className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Password & Account Security
              </h3>
              <p className="text-[11px] text-stone-500">
                {hasAccountPassword
                  ? "Change your password or manage sign-in credentials."
                  : "Set a password to enable email & password sign-in."}
              </p>
            </div>
          </div>

          {profileLoaded && !hasAccountPassword && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/90 text-xs text-amber-900 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Google OAuth Account (No Password Set)</span>
              </div>
              <p className="text-[11px] text-amber-800/90 leading-relaxed">
                You are currently signed in via Google. Create a password below so you can also sign in anytime using email & password.
              </p>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {hasAccountPassword && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700">
                  Current Password
                </label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="h-10 text-xs rounded-xl bg-stone-50/70 border-stone-200 focus:bg-white"
                  required
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700">
                {hasAccountPassword ? "New Password" : "Create Account Password"}
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="8+ chars, uppercase, lowercase, number"
                  className="h-10 text-xs rounded-xl bg-stone-50/70 border-stone-200 focus:bg-white pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-700">
                Confirm New Password
              </label>
              <Input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="h-10 text-xs rounded-xl bg-stone-50/70 border-stone-200 focus:bg-white"
                required
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={isUpdatingPassword}
                className="w-full rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs h-10 cursor-pointer shadow-xs gap-1.5"
              >
                {isUpdatingPassword ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {hasAccountPassword
                        ? "Update Password"
                        : "Set Account Password"}
                    </span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Developer & CRM Dispatch Webhooks Card (Staff Only) */}
      {isStaff && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Code2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Broker CRM & Webhook Integration
                </h3>
                <p className="text-[11px] text-stone-500">
                  Sync live WhatsApp and lead inquiries into Follow Up Boss, KVCore, HubSpot, or Salesforce.
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-md bg-stone-100 text-stone-700 text-xs font-mono font-bold">
              API Version: 2026.1
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
              <div className="text-[11px] font-bold text-stone-700 uppercase tracking-wider font-mono">
                Webhook Destination Endpoint
              </div>
              <div className="p-2.5 rounded-lg bg-stone-900 text-emerald-400 font-mono text-xs overflow-x-auto select-all">
                https://propgrower.com/api/v1/webhook/leads
              </div>
            </div>

            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
              <div className="text-[11px] font-bold text-stone-700 uppercase tracking-wider font-mono">
                PropGrower API Secret Key
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 p-2.5 rounded-lg bg-stone-900 text-stone-300 font-mono text-xs overflow-hidden text-ellipsis">
                  pg_live_948f2a••••••••••••••c901
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (
                      typeof navigator !== "undefined" &&
                      navigator.clipboard
                    ) {
                      navigator.clipboard.writeText(
                        "pg_live_948f2a99148bc827103caec901"
                      );
                    }
                    toast.success("API secret key copied to clipboard.");
                  }}
                  className="rounded-lg h-9 text-xs font-semibold px-3 border-stone-300 hover:bg-stone-100 shrink-0 gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
