import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import {
  isElevatedAdminRole,
  isSuperAdminRole,
  requireStaffSession,
} from "@/lib/adminAuth";
import UserModel from "@/models/User";
import { TemplateOrder } from "@/models/TemplateOrder";
import AgencyProperty from "@/models/AgencyProperty";
import Subscription from "@/models/Subscription";
import PartnerApplication from "@/models/PartnerApplication";
import EscrowDeal from "@/models/EscrowDeal";
import RoomListing from "@/models/RoomListing";
import Lead from "@/models/Lead";
import AuditLog from "@/models/AuditLog";
import { AccountType, UserRole } from "@/types/enums";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const { id } = await context.params;
    await connectToDatabase();

    const user = await UserModel.findById(id)
      .select("-password -resetToken -resetTokenExpiry")
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const uid = String(user._id);
    const email = String(user.email).toLowerCase();
    const cleanPhone = (user.mobile || "").replace(/[\s()-]/g, "");

    const leadContacts: Record<string, string>[] = [{ email }];
    if (cleanPhone) {
      leadContacts.push({ whatsapp: cleanPhone });
      if (user.mobile) leadContacts.push({ whatsapp: user.mobile });
    }

    const [
      templateOrders,
      agencyProperties,
      subscriptions,
      partnerApplications,
      escrowDeals,
      roomListings,
      roomRequests,
    ] = await Promise.all([
      TemplateOrder.find({
        $or: [{ userId: uid }, { "customerInfo.email": email }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      AgencyProperty.find({
        $or: [{ ownerUserId: uid }, { ownerEmail: email }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      Subscription.find({
        $or: [{ userId: uid }, { email }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      PartnerApplication.find({
        $or: [{ userId: uid }, { email }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      EscrowDeal.find({
        $or: [{ brokerEmail: email }, { clientEmail: email }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      RoomListing.find({
        $or: [{ ownerUserId: uid }, { ownerEmail: email }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      Lead.find({
        leadCategory: "room_rental",
        $or: leadContacts,
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      user: JSON.parse(JSON.stringify(user)),
      orders: JSON.parse(JSON.stringify(templateOrders)),
      profile360: {
        templateOrders: JSON.parse(JSON.stringify(templateOrders)),
        agencyProperties: JSON.parse(JSON.stringify(agencyProperties)),
        subscriptions: JSON.parse(JSON.stringify(subscriptions)),
        partnerApplications: JSON.parse(JSON.stringify(partnerApplications)),
        escrowDeals: JSON.parse(JSON.stringify(escrowDeals)),
        roomListings: JSON.parse(JSON.stringify(roomListings)),
        roomRequests: JSON.parse(JSON.stringify(roomRequests)),
      },
    });
  } catch (error) {
    console.error("GET /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load user 360 profile." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();

    await connectToDatabase();

    const target = await UserModel.findById(id);
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const actorIsSuper = isSuperAdminRole(session.user.role);
    const actorIsAdmin = isElevatedAdminRole(session.user.role);
    const isSelf =
      target.email.toLowerCase() === session.user.email.toLowerCase();

    if (isSuperAdminRole(target.role) && !actorIsSuper) {
      return NextResponse.json(
        { error: "Only Super Admins can modify a Super Admin account." },
        { status: 403 }
      );
    }

    if (typeof body.role === "string" && body.role !== target.role) {
      if (!actorIsAdmin) {
        return NextResponse.json(
          { error: "Only Admins or Super Admins can change user roles." },
          { status: 403 }
        );
      }
      if (isSelf) {
        return NextResponse.json(
          { error: "You cannot change your own role from here." },
          { status: 400 }
        );
      }
      if (body.role === UserRole.SUPER_ADMIN && !actorIsSuper) {
        return NextResponse.json(
          { error: "Only Super Admins can assign SUPER_ADMIN." },
          { status: 403 }
        );
      }
      target.role = body.role;
    }

    if (
      typeof body.status === "string" &&
      ["Active", "Suspended", "Pending"].includes(body.status)
    ) {
      if (isSelf && body.status === "Suspended") {
        return NextResponse.json(
          { error: "You cannot suspend your own active account." },
          { status: 400 }
        );
      }
      target.status = body.status as "Active" | "Suspended" | "Pending";
    }

    if (
      typeof body.accountType === "string" &&
      Object.values(AccountType).includes(body.accountType as AccountType)
    ) {
      target.accountType = body.accountType;
    }

    if (typeof body.hasAllTemplatesAccessPass === "boolean") {
      target.hasAllTemplatesAccessPass = body.hasAllTemplatesAccessPass;
      if (body.hasAllTemplatesAccessPass) {
        target.templateAccessGrantedAt = new Date();
      }
    }

    if (typeof body.fullname === "string" && body.fullname.trim()) {
      target.fullname = body.fullname.trim();
    }

    if (typeof body.mobile === "string") {
      target.mobile = body.mobile.trim() || undefined;
    }

    if (typeof body.agreedSplit === "string" && body.agreedSplit.trim()) {
      target.agreedSplit = body.agreedSplit.trim();
    }

    if (typeof body.adminNotes === "string") {
      target.adminNotes = body.adminNotes.trim();
    }

    if (Array.isArray(body.territories)) {
      const cleanTerritories = body.territories
        .map((t: unknown) => String(t).trim())
        .filter(Boolean);
      target.territories = cleanTerritories.length > 0 ? cleanTerritories : ["Doha"];
    }

    await target.save();

    await AuditLog.create({
      title: "User Account Updated",
      detail: `Updated ${target.email} (Role: ${target.role}, Territories: ${target.territories.join(", ")}, Status: ${target.status}).`,
      tag: "USER_UPDATE",
      color: "amber",
      actorEmail: session.user.email,
    });

    const sanitized = target.toObject();
    delete sanitized.password;
    delete sanitized.resetToken;
    delete sanitized.resetTokenExpiry;

    return NextResponse.json({
      success: true,
      user: JSON.parse(JSON.stringify(sanitized)),
    });
  } catch (error) {
    console.error("PATCH /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update user." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    if (!isElevatedAdminRole(session.user.role)) {
      return NextResponse.json(
        { error: "Only Admins or Super Admins can remove accounts." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    await connectToDatabase();

    const target = await UserModel.findById(id);
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (target.email.toLowerCase() === session.user.email.toLowerCase()) {
      return NextResponse.json(
        { error: "You cannot delete your own account." },
        { status: 400 }
      );
    }

    if (isSuperAdminRole(target.role)) {
      return NextResponse.json(
        { error: "Super Admin accounts cannot be deleted." },
        { status: 403 }
      );
    }

    await UserModel.findByIdAndDelete(id);

    await AuditLog.create({
      title: "User Account Removed",
      detail: `Removed user account ${target.email}.`,
      tag: "USER_DELETE",
      color: "red",
      actorEmail: session.user.email,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete user." },
      { status: 500 }
    );
  }
}
