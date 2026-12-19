"use client";

import React, { useRef, useState, useEffect } from "react";
import Image from "next/image";

export type ThumbnailRoundedMode = "all" | "top" | "bottom" | "none";

interface WebsiteLiveThumbnailProps {
  demoUrl?: string;
  thumbnailUrl?: string;
  title: string;
  isHovered?: boolean;
  isInViewport?: boolean;
  aspectRatio?: string;
  height?: string | number;
  className?: string;
  roundedMode?: ThumbnailRoundedMode;
}

export default function WebsiteLiveThumbnail({
  demoUrl,
  thumbnailUrl,
  title,
  isHovered = false,
  isInViewport = true,
  aspectRatio = "4/3",
  height = "100%",
  className = "",
  roundedMode = "top",
}: WebsiteLiveThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [shouldRenderIframe, setShouldRenderIframe] = useState(false);

  const normalizedDemoUrl = demoUrl
    ? demoUrl
        .replace("mest-showcase.vercel.app", "templates.mestschool.com")
        .replace("mest-templates.vercel.app", "templates.mestschool.com")
    : "";

  const VIRTUAL_WIDTH = 1280;
  const VIRTUAL_HEIGHT = 2800;

  useEffect(() => {
    if (thumbnailUrl) return;
    const updateDimensions = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth || 350;
        setScale(width / VIRTUAL_WIDTH);
      }
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, [thumbnailUrl]);

  useEffect(() => {
    if (isInViewport || isHovered) {
      setShouldRenderIframe(true);
    }
  }, [isInViewport, isHovered]);

  let computedPadding = "3px";
  let computedBorderRadius = "17px";

  if (roundedMode === "top") {
    computedPadding = "3px 3px 0 3px";
    computedBorderRadius = "17px 17px 0 0";
  } else if (roundedMode === "bottom") {
    computedPadding = "0 3px 3px 3px";
    computedBorderRadius = "0 0 13px 13px";
  } else if (roundedMode === "none") {
    computedPadding = "0";
    computedBorderRadius = "0";
  }

  if (thumbnailUrl) {
    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full select-none bg-white ${className}`}
        style={{
          aspectRatio,
          height,
          padding: computedPadding,
        }}
      >
        <div
          className="relative w-full h-full overflow-hidden"
          style={{ borderRadius: computedBorderRadius }}
        >
          <div className="scrolling-image product-scrolling-image absolute top-0 left-0 w-full min-h-[100cqh] will-change-transform">
            <Image
              src={thumbnailUrl}
              alt={title}
              width={1200}
              height={3000}
              priority={false}
              quality={95}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 550px"
              className="w-full min-h-[100cqh] h-auto object-cover object-top block"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden select-none bg-white ${className}`}
      style={{ aspectRatio, height }}
    >
      {!iframeLoaded && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-100 animate-pulse">
          <div className="w-12 h-12 rounded-xl bg-gray-300" />
        </div>
      )}

      {shouldRenderIframe && normalizedDemoUrl && (
        <div
          className="live-scroll-wrapper"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: `${VIRTUAL_WIDTH}px`,
            height: `${VIRTUAL_HEIGHT}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            opacity: iframeLoaded ? 1 : 0,
            transition: "opacity 0.4s ease-in-out",
            pointerEvents: "none",
          }}
        >
          <iframe
            src={normalizedDemoUrl}
            title={title}
            loading="lazy"
            tabIndex={-1}
            aria-hidden="true"
            scrolling="no"
            onLoad={() => setIframeLoaded(true)}
            style={{
              width: "100%",
              height: "100%",
              border: 0,
              pointerEvents: "none",
              display: "block",
            }}
          />
        </div>
      )}
    </div>
  );
}
