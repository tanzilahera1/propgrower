import mongoose, { Schema, Model } from "mongoose";

export type RoomCity = "doha" | "madeira" | "dubai";
export type RoomListingStatus =
  | "pending_review"
  | "available"
  | "matched"
  | "closed";

export type RoomMarketingStage =
  | "pending_review"
  | "marketing_organic"
  | "marketing_paid_ads"
  | "lead_filtered"
  | "viewing_assigned"
  | "deal_closed"
  | "archived";

export type AssignedLeadOutcome = "viewing_sent" | "not_closed" | "deal_closed";

export interface IAssignedTenantLead {
  leadRef: string;
  tenantName: string;
  tenantWhatsapp: string;
  leadId?: string;
  notes?: string;
  outcome: AssignedLeadOutcome;
  assignedAt: Date;
  closedAt?: Date;
}

export interface IRoomListingSchema {
  listingCode: string;
  submittedByRole: "coordinator" | "owner" | "admin";
  coordinatorUserId?: string;
  coordinatorName?: string;
  coordinatorEmail?: string;
  coordinatorWhatsapp?: string;
  ownerUserId?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerWhatsapp?: string;
  city: RoomCity;
  neighborhood: string;
  title: string;
  roomType: string;
  description?: string;
  features: string[];
  images: string[];
  videoUrl?: string;
  monthlyRent: number;
  currency: "QAR" | "EUR" | "AED" | "USD";
  commissionAgreed: string;
  commissionAmount: number;
  coordinatorShare70Amount: number;
  platformShare30Amount: number;
  commissionStatus: "unpaid" | "invoiced" | "paid";
  settlementStatus: "pending" | "due_from_coordinator" | "settled";
  marketingStage: RoomMarketingStage;
  status: RoomListingStatus;
  matchedSeekerName?: string;
  matchedSeekerWhatsapp?: string;
  matchedLeadId?: string;
  assignedLeads: IAssignedTenantLead[];
  notionPageId?: string;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const RoomListingSchema = new Schema<IRoomListingSchema>(
  {
    listingCode: { type: String, required: true, unique: true },
    submittedByRole: {
      type: String,
      enum: ["coordinator", "owner", "admin"],
      default: "owner",
    },
    coordinatorUserId: { type: String, index: true },
    coordinatorName: { type: String, trim: true },
    coordinatorEmail: { type: String, trim: true, lowercase: true },
    coordinatorWhatsapp: { type: String, trim: true },
    ownerUserId: { type: String, index: true },
    ownerName: { type: String, trim: true, default: "" },
    ownerEmail: { type: String, trim: true, lowercase: true },
    ownerWhatsapp: { type: String, trim: true, default: "" },
    city: {
      type: String,
      enum: ["doha", "madeira", "dubai"],
      required: true,
      default: "doha",
      index: true,
    },
    neighborhood: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    roomType: {
      type: String,
      required: true,
      default: "Private Room",
    },
    description: { type: String, trim: true },
    features: { type: [String], default: [] },
    images: { type: [String], default: [] },
    videoUrl: { type: String, trim: true },
    monthlyRent: { type: Number, required: true, min: 1 },
    currency: {
      type: String,
      enum: ["QAR", "EUR", "AED", "USD"],
      default: "QAR",
    },
    commissionAgreed: {
      type: String,
      default: "50% First Month Rent",
    },
    commissionAmount: { type: Number, default: 0 },
    coordinatorShare70Amount: { type: Number, default: 0 },
    platformShare30Amount: { type: Number, default: 0 },
    commissionStatus: {
      type: String,
      enum: ["unpaid", "invoiced", "paid"],
      default: "unpaid",
    },
    settlementStatus: {
      type: String,
      enum: ["pending", "due_from_coordinator", "settled"],
      default: "pending",
    },
    marketingStage: {
      type: String,
      enum: [
        "pending_review",
        "marketing_organic",
        "marketing_paid_ads",
        "lead_filtered",
        "viewing_assigned",
        "deal_closed",
        "archived",
      ],
      default: "pending_review",
      index: true,
    },
    status: {
      type: String,
      enum: ["pending_review", "available", "matched", "closed"],
      default: "pending_review",
      index: true,
    },
    matchedSeekerName: { type: String, trim: true },
    matchedSeekerWhatsapp: { type: String, trim: true },
    matchedLeadId: { type: String },
    assignedLeads: {
      type: [
        new Schema<IAssignedTenantLead>(
          {
            leadRef: { type: String, required: true },
            tenantName: { type: String, required: true, trim: true },
            tenantWhatsapp: { type: String, required: true, trim: true },
            leadId: { type: String },
            notes: { type: String, trim: true },
            outcome: {
              type: String,
              enum: ["viewing_sent", "not_closed", "deal_closed"],
              default: "viewing_sent",
            },
            assignedAt: { type: Date, default: Date.now },
            closedAt: { type: Date },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    notionPageId: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
    collection: "roomlistings",
  }
);

RoomListingSchema.index({ ownerEmail: 1, city: 1 });
RoomListingSchema.index({ coordinatorEmail: 1, city: 1 });

export const RoomListing: Model<IRoomListingSchema> =
  (mongoose.models.RoomListing as Model<IRoomListingSchema>) ||
  mongoose.model<IRoomListingSchema>("RoomListing", RoomListingSchema);

export default RoomListing;
