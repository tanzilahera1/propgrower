import mongoose, { Schema, Model } from "mongoose";

export type TemplatePaymentMethod =
  | "manual-bkash"
  | "manual-nagad"
  | "manual-rocket";

export interface ITemplateOrderSchema {
  orderId: string;
  userId?: string;
  orderType: "single-template" | "all-templates-pass";
  productId?: string;
  productSlug?: string;
  productTitle: string;
  amount: number;
  currency: "BDT" | "USD";
  paymentMethod: TemplatePaymentMethod;
  manualPaymentInfo: {
    paymentNumber: string;
    transactionId: string;
    accountType: string;
  };
  customerInfo: {
    name: string;
    email: string;
    phone: string;
  };
  status: "pending" | "verified" | "rejected";
  source?: "web-checkout" | "admin-manual";
  verifiedBy?: string;
  verifiedAt?: Date;
  rejectionReason?: string;
  adminNotes?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const TemplateOrderSchema = new Schema<ITemplateOrderSchema>(
  {
    orderId: { type: String, required: true, unique: true },
    userId: { type: String, index: true },
    orderType: {
      type: String,
      enum: ["single-template", "all-templates-pass"],
      required: true,
      default: "single-template",
    },
    productId: { type: String },
    productSlug: { type: String },
    productTitle: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 },
    currency: {
      type: String,
      enum: ["BDT", "USD"],
      default: "BDT",
    },
    paymentMethod: {
      type: String,
      enum: ["manual-bkash", "manual-nagad", "manual-rocket"],
      required: true,
    },
    manualPaymentInfo: {
      paymentNumber: { type: String, required: true, trim: true },
      transactionId: { type: String, required: true, trim: true, uppercase: true },
      accountType: { type: String, default: "Personal" },
    },
    customerInfo: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
    },
    status: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    source: {
      type: String,
      enum: ["web-checkout", "admin-manual"],
      default: "web-checkout",
    },
    verifiedBy: { type: String },
    verifiedAt: { type: Date },
    rejectionReason: { type: String, trim: true },
    adminNotes: { type: String, trim: true },
    ipAddress: { type: String },
    userAgent: { type: String },
  },
  {
    timestamps: true,
    collection: "templateorders",
  }
);

TemplateOrderSchema.index({ "customerInfo.email": 1, status: 1 });
TemplateOrderSchema.index({ status: 1, createdAt: -1 });

export const TemplateOrder: Model<ITemplateOrderSchema> =
  (mongoose.models.TemplateOrder as Model<ITemplateOrderSchema>) ||
  mongoose.model<ITemplateOrderSchema>("TemplateOrder", TemplateOrderSchema);

export default TemplateOrder;
