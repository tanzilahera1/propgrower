"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface SidebarEdgeToggleProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function SidebarEdgeToggle({
  collapsed,
  onToggle,
}: SidebarEdgeToggleProps) {
  return (
    <div className="absolute top-0 bottom-0 -right-3 w-6 z-30 pointer-events-none">
      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-transparent group-hover/sidebar:bg-amber-400/70 transition-colors duration-200" />
      <div className="sticky top-1/2 -translate-y-1/2 flex justify-center pointer-events-auto">
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={
            collapsed ? "Expand Sidebar (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)"
          }
          className="w-6 h-6 rounded-full bg-white border border-slate-300 shadow-md text-slate-600 hover:text-amber-600 hover:border-amber-500 hover:scale-110 flex items-center justify-center cursor-pointer transition-all duration-150 opacity-0 scale-90 group-hover/sidebar:opacity-100 group-hover/sidebar:scale-100 focus-visible:opacity-100 focus-visible:scale-100"
        >
          {collapsed ? (
            <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <ChevronLeft className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
