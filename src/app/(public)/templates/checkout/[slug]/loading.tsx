import React from "react";

export default function CheckoutLoading() {
  return (
    <div className="bg-slate-50 min-h-screen pt-16 sm:pt-20 pb-20 animate-pulse">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <div className="h-4 w-36 rounded bg-gray-200" />
          <div className="h-8 w-64 rounded bg-gray-200" />
          <div className="h-4 w-96 max-w-full rounded bg-gray-200" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 h-[620px] rounded-2xl bg-gray-200" />
          <div className="lg:col-span-5 h-[420px] rounded-2xl bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
