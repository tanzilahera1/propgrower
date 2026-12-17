export enum ProductCategory {
  WEBSITE = "website",
  NOTION_TEMPLATE = "notion-template",
  EBOOK = "ebook",
  ACADEMIC = "academic",
}

export enum ProductStatus {
  DRAFT = "draft",
  PUBLISHED = "published",
  ARCHIVED = "archived",
}

export enum PreviewType {
  WEBSITE_LIVE = "website-live",
  NOTION_IMAGES = "notion-images",
  PDF_SAMPLE = "pdf-sample",
  EXTERNAL = "external",
  NONE = "none",
}

export enum StorageType {
  LOCAL = "local",
  GUMROAD = "gumroad",
  GOOGLE_DRIVE = "google-drive",
  VERCEL_BLOB = "vercel-blob",
}

export interface IProductImage {
  url: string;
  alt: string;
  order: number;
}

export interface IPreviewConfig {
  type: PreviewType;
  websiteRoute?: string;
  notionImages?: string[];
  notionDuplicateLink?: string;
  samplePdfUrl?: string;
  externalUrl?: string;
}

export interface IDownloadConfig {
  storageType: StorageType;
  localPath?: string;
  externalUrl?: string;
  fileSize?: string;
  fileFormat?: string;
}

export interface IPayment {
  gumroad: {
    enabled: boolean;
    productUrl?: string;
    productId?: string;
  };
  manual: {
    enabled: boolean;
    instructions?: string;
    bkashNumber?: string;
    nagadNumber?: string;
  };
}

export interface IProductStats {
  views: number;
  downloads: number;
  sales: number;
  rating: number;
  reviewCount: number;
}

export interface ITemplateProductClient {
  _id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description: string;
  category: ProductCategory;
  subCategory?: string;
  regularPriceUSD: number;
  salePriceUSD?: number;
  salePriceBDT?: number;
  images: IProductImage[];
  thumbnail: string;
  videoUrl?: string;
  previewConfig: IPreviewConfig;
  downloadConfig: IDownloadConfig;
  payment: IPayment;
  features: string[];
  techStack?: string[];
  perfectFor?: string[];
  includesFiles: string[];
  version?: string;
  lastUpdated?: string | Date;
  tags: string[];
  metaTitle?: string;
  metaDescription?: string;
  featured: boolean;
  trending: boolean;
  bestseller: boolean;
  status: ProductStatus;
  stats: IProductStats;
  createdAt: string | Date;
  updatedAt: string | Date;
}
