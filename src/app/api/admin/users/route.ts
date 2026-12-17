import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { isElevatedAdminRole, requireStaffSession } from "@/lib/adminAuth";
import UserModel from "@/models/User";
import { TemplateOrder } from "@/models/TemplateOrder";
import AgencyProperty from "@/models/AgencyProperty";
import Subscription from "@/models/Subscription";
import PartnerApplication from "@/models/PartnerApplication";
import EscrowDeal from "@/models/EscrowDeal";
import RoomListing from "@/models/RoomListing";
import Lead from "@/models/Lead";
import AuditLog from "@/models/AuditLog";
import { generateUserId } from "@/lib/generateUserId";
import { AccountType, ServiceVertical, UserRole } from "@/types/enums";

export async function GET(request: NextRequest) {
  await connection();
  const { unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const roleFilter = searchParams.get("role");
    const statusFilter = searchParams.get("status");
    const passFilter = searchParams.get("pass");
    const territoryFilter = searchParams.get("territory");
    const serviceFilter = searchParams.get("service");

    const filter: Record<string, unknown> = {};
    if (roleFilter && roleFilter !== "all") {
      filter.role = roleFilter;
    }
    if (statusFilter && statusFilter !== "all") {
      filter.status = statusFilter;
    }
    if (passFilter === "only") {
      filter.hasAllTemplatesAccessPass = true;
    }
    if (territoryFilter && territoryFilter !== "all") {
      filter.territories = { $regex: new RegExp(territoryFilter, "i") };
    }
    if (search) {
      filter.$or = [
        { fullname: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { userId: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
      ];
    }

    const [
      users,
      templateAgg,
      agencyDocs,
      subscriptionDocs,
      partnerDocs,
      escrowAgg,
      roomListingDocs,
      roomLeadDocs,
    ] = await Promise.all([
      UserModel.find(filter)
        .select("-password -resetToken -resetTokenExpiry")
        .sort({ createdAt: -1 })
        .limit(400)
        .lean(),
      TemplateOrder.aggregate([
        {
          $group: {
            _id: "$customerInfo.email",
            totalOrders: { $sum: 1 },
            verifiedOrders: {
              $sum: { $cond: [{ $eq: ["$status", "verified"] }, 1, 0] },
            },
            verifiedSpentBDT: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$status", "verified"] },
                      { $eq: ["$currency", "BDT"] },
                    ],
                  },
                  "$amount",
                  0,
                ],
              },
            },
          },
        },
      ]),
      AgencyProperty.find({}).lean(),
      Subscription.find({}).sort({ updatedAt: -1 }).lean(),
      PartnerApplication.find({}).sort({ updatedAt: -1 }).lean(),
      EscrowDeal.aggregate([
        {
          $group: {
            _id: "$brokerEmail",
            dealCount: { $sum: 1 },
            totalCommission: { $sum: "$brokerCommission" },
          },
        },
      ]),
      RoomListing.find({}).lean(),
      Lead.find({ leadCategory: "room_rental" })
        .select("email whatsapp territory status")
        .lean(),
    ]);

    const templatesByEmail = new Map<
      string,
      { totalOrders: number; verifiedOrders: number; verifiedSpentBDT: number }
    >();
    for (const row of templateAgg) {
      if (row._id) {
        templatesByEmail.set(String(row._id).toLowerCase(), {
          totalOrders: row.totalOrders || 0,
          verifiedOrders: row.verifiedOrders || 0,
          verifiedSpentBDT: row.verifiedSpentBDT || 0,
        });
      }
    }

    const escrowByEmail = new Map<string, { dealCount: number; totalCommission: number }>();
    for (const row of escrowAgg) {
      if (row._id) {
        escrowByEmail.set(String(row._id).toLowerCase(), {
          dealCount: row.dealCount || 0,
          totalCommission: row.totalCommission || 0,
        });
      }
    }

    const agencyByUserKey = new Map<
      string,
      { campaignCount: number; totalGmv: number; totalAdBudget: number }
    >();
    for (const prop of agencyDocs) {
      const keys = [prop.ownerUserId, prop.ownerEmail?.toLowerCase()].filter(Boolean) as string[];
      for (const k of keys) {
        const cur = agencyByUserKey.get(k) || {
          campaignCount: 0,
          totalGmv: 0,
          totalAdBudget: 0,
        };
        cur.campaignCount += 1;
        cur.totalGmv += prop.directGmv || 0;
        cur.totalAdBudget += prop.monthlyAdBudget || 0;
        agencyByUserKey.set(k, cur);
      }
    }

    const subByUserKey = new Map<
      string,
      {
        planTier: string;
        status: string;
        dailyQuota: number;
        monthlyQuota: number;
        leadsDeliveredToday: number;
      }
    >();
    for (const sub of subscriptionDocs) {
      const keys = [sub.userId, sub.email?.toLowerCase()].filter(Boolean) as string[];
      for (const k of keys) {
        if (!subByUserKey.has(k)) {
          subByUserKey.set(k, {
            planTier: sub.planTier,
            status: sub.status,
            dailyQuota: sub.dailyQuota,
            monthlyQuota: sub.monthlyQuota,
            leadsDeliveredToday: sub.leadsDeliveredToday,
          });
        }
      }
    }

    const partnerByUserKey = new Map<
      string,
      { partnerStatus: string; agreedSplit: string; dealsClosed: number }
    >();
    for (const p of partnerDocs) {
      const keys = [p.userId, p.email?.toLowerCase()].filter(Boolean) as string[];
      for (const k of keys) {
        if (!partnerByUserKey.has(k)) {
          partnerByUserKey.set(k, {
            partnerStatus: p.status,
            agreedSplit: p.agreedSplit,
            dealsClosed: p.dealsClosed || 0,
          });
        }
      }
    }

    const roomsByUserKey = new Map<
      string,
      { listingsCount: number; matchedCount: number; primaryCity?: string }
    >();
    for (const rm of roomListingDocs) {
      const keys = [rm.ownerUserId, rm.ownerEmail?.toLowerCase()].filter(Boolean) as string[];
      for (const k of keys) {
        const cur = roomsByUserKey.get(k) || {
          listingsCount: 0,
          matchedCount: 0,
          primaryCity: rm.city,
        };
        cur.listingsCount += 1;
        if (rm.status === "matched") cur.matchedCount += 1;
        roomsByUserKey.set(k, cur);
      }
    }

    const roomReqByContact = new Map<string, number>();
    for (const lead of roomLeadDocs) {
      if (lead.email) {
        const em = lead.email.toLowerCase();
        roomReqByContact.set(em, (roomReqByContact.get(em) || 0) + 1);
      }
      if (lead.whatsapp) {
        const wa = lead.whatsapp.replace(/[\s()-]/g, "");
        roomReqByContact.set(wa, (roomReqByContact.get(wa) || 0) + 1);
      }
    }

    const allEnriched = users.map((u) => {
      const uid = String(u._id);
      const emailKey = String(u.email).toLowerCase();
      const phoneKey = (u.mobile || "").replace(/[\s()-]/g, "");

      const tmpl = templatesByEmail.get(emailKey) || {
        totalOrders: 0,
        verifiedOrders: 0,
        verifiedSpentBDT: 0,
      };
      const agency = agencyByUserKey.get(uid) ||
        agencyByUserKey.get(emailKey) || {
          campaignCount: 0,
          totalGmv: 0,
          totalAdBudget: 0,
        };
      const leadsSub = subByUserKey.get(uid) || subByUserKey.get(emailKey) || null;
      const partner = partnerByUserKey.get(uid) || partnerByUserKey.get(emailKey) || null;
      const escrow = escrowByEmail.get(emailKey) || { dealCount: 0, totalCommission: 0 };
      const roomOwn = roomsByUserKey.get(uid) ||
        roomsByUserKey.get(emailKey) || {
          listingsCount: 0,
          matchedCount: 0,
          primaryCity: undefined,
        };
      const roomRequestsCount =
        (emailKey ? roomReqByContact.get(emailKey) || 0 : 0) +
        (phoneKey ? roomReqByContact.get(phoneKey) || 0 : 0);

      const hasPass = Boolean(u.hasAllTemplatesAccessPass);
      const activeServices: ServiceVertical[] = [];

      if (hasPass || tmpl.totalOrders > 0) activeServices.push("templates");
      if (agency.campaignCount > 0 || u.role === UserRole.CLIENT)
        activeServices.push("agency");
      if (leadsSub || u.isSubscribed || u.role === UserRole.BROKER)
        activeServices.push("leads");
      if (
        partner ||
        escrow.dealCount > 0 ||
        u.role === UserRole.COORDINATOR ||
        u.role === UserRole.PARTNER
      )
        activeServices.push("coordinators");
      if (
        roomOwn.listingsCount > 0 ||
        roomRequestsCount > 0 ||
        u.role === UserRole.PROPERTY_OWNER
      )
        activeServices.push("find-room");

      return {
        ...u,
        _id: uid,
        territories:
          Array.isArray(u.territories) && u.territories.length > 0
            ? u.territories
            : ["Doha"],
        hasAllTemplatesAccessPass: hasPass,
        orderStats: tmpl,
        serviceSummary: {
          activeServices,
          templates: {
            ...tmpl,
            hasPass,
          },
          agency,
          leads: leadsSub,
          coordinators: {
            partnerStatus: partner?.partnerStatus || null,
            agreedSplit: partner?.agreedSplit || u.agreedSplit || "70/30",
            dealsClosed: partner?.dealsClosed || 0,
            escrowCount: escrow.dealCount,
          },
          findRoom: {
            listingsCount: roomOwn.listingsCount,
            matchedCount: roomOwn.matchedCount,
            requestsCount: roomRequestsCount,
            primaryCity: roomOwn.primaryCity || null,
          },
        },
      };
    });

    const filteredByService = allEnriched.filter((u) => {
      if (!serviceFilter || serviceFilter === "all") return true;
      if (serviceFilter === "staff") {
        return [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.OPERATOR].includes(
          u.role as UserRole
        );
      }
      return u.serviceSummary.activeServices.includes(
        serviceFilter as ServiceVertical
      );
    });

    const summary = {
      total: allEnriched.length,
      active: allEnriched.filter((u) => u.status === "Active").length,
      allPassHolders: allEnriched.filter((u) => u.hasAllTemplatesAccessPass)
        .length,
      templatesUsers: allEnriched.filter((u) =>
        u.serviceSummary.activeServices.includes("templates")
      ).length,
      agencyClients: allEnriched.filter((u) =>
        u.serviceSummary.activeServices.includes("agency")
      ).length,
      leadSubscribers: allEnriched.filter((u) =>
        u.serviceSummary.activeServices.includes("leads")
      ).length,
      coordinators: allEnriched.filter((u) =>
        u.serviceSummary.activeServices.includes("coordinators")
      ).length,
      findRoomUsers: allEnriched.filter((u) =>
        u.serviceSummary.activeServices.includes("find-room")
      ).length,
      staff: allEnriched.filter((u) =>
        [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.OPERATOR].includes(
          u.role as UserRole
        )
      ).length,
    };

    return NextResponse.json({
      success: true,
      users: JSON.parse(JSON.stringify(filteredByService)),
      summary,
    });
  } catch (error) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to load 5-service user directory." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    if (!isElevatedAdminRole(session.user.role)) {
      return NextResponse.json(
        { error: "Only Admins or Super Admins can create users directly." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const fullname =
      typeof body.fullname === "string" ? body.fullname.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const mobile =
      typeof body.mobile === "string" && body.mobile.trim()
        ? body.mobile.trim()
        : undefined;
    const password =
      typeof body.password === "string" && body.password.trim()
        ? body.password.trim()
        : "";
    const role =
      typeof body.role === "string" &&
      Object.values(UserRole).includes(body.role as UserRole)
        ? body.role
        : UserRole.USER;
    const accountType =
      typeof body.accountType === "string" &&
      Object.values(AccountType).includes(body.accountType as AccountType)
        ? body.accountType
        : AccountType.FREE;
    const hasAllTemplatesAccessPass = Boolean(body.hasAllTemplatesAccessPass);
    const territories =
      Array.isArray(body.territories) && body.territories.length > 0
        ? body.territories.map(String)
        : ["Doha"];

    if (!fullname || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Full name and a valid email address are required." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existing = await UserModel.findOne({ email }).select("_id");
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    if (mobile) {
      const mobileTaken = await UserModel.findOne({ mobile }).select("_id");
      if (mobileTaken) {
        return NextResponse.json(
          { error: "This mobile number is already assigned to another user." },
          { status: 409 }
        );
      }
    }

    const userId = await generateUserId();
    const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;

    const created = await UserModel.create({
      userId,
      fullname,
      email,
      mobile,
      password: hashedPassword,
      role,
      accountType,
      hasAllTemplatesAccessPass,
      templateAccessGrantedAt: hasAllTemplatesAccessPass ? new Date() : undefined,
      status: "Active",
      territories,
      agreedSplit:
        typeof body.agreedSplit === "string" && body.agreedSplit.trim()
          ? body.agreedSplit.trim()
          : "70/30",
      adminNotes:
        typeof body.adminNotes === "string" ? body.adminNotes.trim() : undefined,
    });

    await AuditLog.create({
      title: "Admin Created User",
      detail: `Created user ${created.email} (${created.role}, Territories: ${territories.join(", ")}).`,
      tag: "USER_CREATE",
      color: "green",
      actorEmail: session.user.email,
    });

    const sanitized = created.toObject();
    delete sanitized.password;

    return NextResponse.json(
      {
        success: true,
        user: JSON.parse(JSON.stringify(sanitized)),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to create user." },
      { status: 500 }
    );
  }
}
