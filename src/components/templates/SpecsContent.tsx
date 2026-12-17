"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { ITemplateProductClient } from "@/types/template";

export default function SpecsContent({
  product,
}: {
  product: ITemplateProductClient;
}) {
  const renderListSection = (
    title: string,
    items: string[],
    colorClass: string,
    emoji: string
  ) => {
    if (!items || items.length === 0) return null;
    return (
      <div>
        <h4 className="mb-3 text-sm sm:text-base font-semibold text-gray-900 flex items-center gap-1.5">
          <span>{emoji}</span> {title}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {items.map((item, index) => (
            <div
              key={index}
              className="flex items-start gap-2 p-2.5 rounded-lg bg-gray-50/80 hover:bg-gray-100 border border-gray-100 transition-colors"
            >
              <CheckCircle2
                size={15}
                className={`mt-0.5 shrink-0 ${colorClass}`}
              />
              <span className="text-xs sm:text-sm text-gray-700 leading-snug">
                {item}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {renderListSection(
        "Key Features",
        product.features || [],
        "text-blue-600",
        "✨"
      )}
      {renderListSection(
        "What's Included",
        product.includesFiles || [],
        "text-emerald-600",
        "📦"
      )}
      {renderListSection(
        "Perfect For",
        product.perfectFor || [],
        "text-blue-600",
        "🏗️"
      )}
      {renderListSection(
        "Tech Stack",
        product.techStack || [],
        "text-blue-600",
        "⚙️"
      )}
    </div>
  );
}
