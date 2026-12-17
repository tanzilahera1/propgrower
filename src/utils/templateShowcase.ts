export const SHOWCASE_BASE_URL =
  process.env.NEXT_PUBLIC_TEMPLATES_SHOWCASE_URL ||
  "https://templates.mestschool.com";

export const CATEGORY_MAP: Record<string, string> = {
  ecommerce: "ecommerce",
  portfolio: "portfolio",
  services: "services",
  health: "health",
  "real-estate": "real-estate",
  education: "education",
  legal: "legal",
  charity: "charity",
  wedding: "services",
  restaurant: "ecommerce",
  contractor: "services",
  "home-service": "services",
  automotive: "services",
  "pet-care": "services",
  "graphic-designer": "portfolio",
  fitness: "health",
};

export interface ProductPreviewLike {
  slug?: string;
  category?: string;
  subCategory?: string;
  previewConfig?: {
    externalUrl?: string;
    websiteRoute?: string;
  };
}

export function getTemplateLiveDemoUrl(product: ProductPreviewLike): string {
  if (!product || !product.slug) {
    return SHOWCASE_BASE_URL;
  }

  if (product.previewConfig?.externalUrl) {
    try {
      const url = new URL(product.previewConfig.externalUrl);
      if (url.pathname && url.pathname !== "/") {
        return `${SHOWCASE_BASE_URL}${url.pathname}`;
      }
    } catch {
      if (product.previewConfig.externalUrl.startsWith("/")) {
        return `${SHOWCASE_BASE_URL}${product.previewConfig.externalUrl}`;
      }
    }
  }

  const rawSubCategory = (product.subCategory || "").toLowerCase().trim();
  const matchedCategory =
    CATEGORY_MAP[rawSubCategory] || (rawSubCategory ? rawSubCategory : "ecommerce");

  return `${SHOWCASE_BASE_URL}/${matchedCategory}/${product.slug}`;
}
