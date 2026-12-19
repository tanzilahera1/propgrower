import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPartnerApplication extends Document {
  userId?: string;
  fullName: string;
  whatsapp: string;
  email: string;
  territory: string;
  experience: string;
  agencyAffiliation?: string;
  agreedSplit: string; // Standard "70/30" coordinator split
  status: "pending_review" | "approved" | "active" | "rejected";
  notes?: string;
  dealsClosed: number;
  totalCommissionPaid: number;
  createdAt: Date;
  updatedAt: Date;
}

const PartnerApplicationSchema = new Schema<IPartnerApplication>(
  {
    userId: { type: String, index: true },
    fullName: { type: String, required: true, trim: true },
    whatsapp: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    territory: { type: String, required: true },
    experience: { type: String, required: true },
    agencyAffiliation: { type: String, trim: true },
    agreedSplit: { type: String, default: "70/30" },
    status: {
      type: String,
      enum: ["pending_review", "approved", "active", "rejected"],
      default: "pending_review",
    },
    notes: { type: String },
    dealsClosed: { type: Number, default: 0 },
    totalCommissionPaid: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const PartnerApplication: Model<IPartnerApplication> =
  mongoose.models.PartnerApplication ||
  mongoose.model<IPartnerApplication>(
    "PartnerApplication",
    PartnerApplicationSchema
  );

export type ICoordinatorApplication = IPartnerApplication;
export const CoordinatorApplication = PartnerApplication;

export default PartnerApplication;
