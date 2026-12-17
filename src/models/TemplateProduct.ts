import mongoose, { Schema, Model } from "mongoose";
import {
  ProductCategory,
  ProductStatus,
  PreviewType,
  StorageType,
  IProductImage,
  IPreviewConfig,
  IDownloadConfig,
  IPayment,
  IProductStats,
} from "@/types/template";

export interface ITemplateProductSchema {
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
  lastUpdated?: Date;
  tags: string[];
  metaTitle?: string;
  metaDescription?: string;
  featured: boolean;
  trending: boolean;
  bestseller: boolean;
  status: ProductStatus;
  stats: IProductStats;
  createdAt?: Date;
  updatedAt?: Date;
}

const TemplateProductSchema = new Schema<ITemplateProductSchema>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subtitle: String,
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
      enum: Object.values(ProductCategory),
      default: ProductCategory.WEBSITE,
    },
    subCategory: {
      type: String,
      trim: true,
      lowercase: true,
    },
    regularPriceUSD: {
      type: Number,
      required: true,
    },
    salePriceUSD: Number,
    salePriceBDT: Number,
    images: [
      {
        url: { type: String, required: true },
        alt: { type: String, required: true },
        order: { type: Number, required: true },
        _id: false,
      },
    ],
    thumbnail: {
      type: String,
      required: true,
    },
    videoUrl: String,
    previewConfig: {
      type: {
        type: String,
        enum: Object.values(PreviewType),
        default: PreviewType.WEBSITE_LIVE,
      },
      websiteRoute: String,
      notionImages: [String],
      notionDuplicateLink: String,
      samplePdfUrl: String,
      externalUrl: String,
      _id: false,
    },
    downloadConfig: {
      storageType: {
        type: String,
        enum: Object.values(StorageType),
        default: StorageType.LOCAL,
      },
      localPath: String,
      externalUrl: String,
      fileSize: String,
      fileFormat: String,
      _id: false,
    },
    payment: {
      gumroad: {
        enabled: { type: Boolean, default: false },
        productUrl: String,
        productId: String,
      },
      manual: {
        enabled: { type: Boolean, default: true },
        instructions: String,
        bkashNumber: String,
        nagadNumber: String,
      },
      _id: false,
    },
    features: [String],
    techStack: [String],
    perfectFor: [String],
    includesFiles: [String],
    version: String,
    lastUpdated: Date,
    tags: [String],
    metaTitle: String,
    metaDescription: String,
    featured: {
      type: Boolean,
      default: false,
    },
    trending: {
      type: Boolean,
      default: false,
    },
    bestseller: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: Object.values(ProductStatus),
      default: ProductStatus.PUBLISHED,
    },
    stats: {
      views: { type: Number, default: 0 },
      downloads: { type: Number, default: 0 },
      sales: { type: Number, default: 0 },
      rating: { type: Number, default: 5 },
      reviewCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

TemplateProductSchema.index({ category: 1, status: 1, featured: -1, createdAt: -1 });
TemplateProductSchema.index({ subCategory: 1, status: 1 });

export const TemplateProduct: Model<ITemplateProductSchema> =
  (mongoose.models.TemplateProduct as Model<ITemplateProductSchema>) ||
  mongoose.model<ITemplateProductSchema>(
    "TemplateProduct",
    TemplateProductSchema,
    "templateproducts"
  );

export default TemplateProduct;
