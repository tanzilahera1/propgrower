import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireStaffSession } from "@/lib/adminAuth";
import UserModel from "@/models/User";
import AgencyProperty from "@/models/AgencyProperty";
import Subscription from "@/models/Subscription";
import PartnerApplication from "@/models/PartnerApplication";
import RoomListing, { RoomCity } from "@/models/RoomListing";
import AuditLog from "@/models/AuditLog";

function genCode(prefix: string) {
  return `${prefix}-${Date.now().toString(36).slice(-3).toUpperCase()}${Math.floor(
    10 + Math.random() * 90
  )}`;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { action } = body;

    await connectToDatabase();
    const user = await UserModel.findById(id);
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const uid = String(user._id);
    const email = user.email.toLowerCase();
    const primaryTerritory =
      typeof body.territory === "string" && body.territory.trim()
        ? body.territory.trim()
        : user.territories?.[0] || "Doha";

    if (action === "create_agency_campaign") {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const engineDomain =
        typeof body.engineDomain === "string" ? body.engineDomain.trim() : "";
      if (!name || !engineDomain) {
        return NextResponse.json(
          { error: "Business/Property name and campaign domain are required." },
          { status: 400 }
        );
      }

      const created = await AgencyProperty.create({
        ownerUserId: uid,
        ownerEmail: email,
        propertyId: genCode("AGY"),
        name,
        ownerName: user.fullname,
        territory: primaryTerritory,
        engineDomain,
        adPlatform: body.adPlatform || "Meta Ads",
        monthlyAdBudget: Number(body.monthlyAdBudget) || 500,
        directGmv: Number(body.directGmv) || 0,
        otaSavings: 0,
        directShare: 75,
        status: "Active Engine",
      });

      await AuditLog.create({
        title: "Agency Ads Campaign Assigned",
        detail: `Assigned ${name} (${engineDomain}) to ${email}.`,
        tag: "AGENCY_ASSIGN",
        color: "blue",
        actorEmail: session.user.email,
      });

      return NextResponse.json({
        success: true,
        item: JSON.parse(JSON.stringify(created)),
      });
    }

    if (action === "upsert_lead_subscription") {
      const planTier = ["silver", "gold", "platinum"].includes(body.planTier)
        ? body.planTier
        : "silver";
      const status = ["active", "paused", "canceled"].includes(body.status)
        ? body.status
        : "active";
      const dailyQuota = Number(body.dailyQuota) || (planTier === "platinum" ? 5 : planTier === "gold" ? 3 : 2);
      const monthlyQuota = Number(body.monthlyQuota) || dailyQuota * 30;
      const priceMonthly = Number(body.priceMonthly) || (planTier === "platinum" ? 1490 : planTier === "gold" ? 890 : 490);

      let sub = await Subscription.findOne({
        $or: [{ userId: uid }, { email }],
      });

      if (!sub) {
        sub = await Subscription.create({
          userId: uid,
          brokerName: user.fullname,
          whatsapp: user.mobile || "Pending WhatsApp",
          email,
          territory: primaryTerritory,
          planTier,
          dailyQuota,
          monthlyQuota,
          priceMonthly,
          status,
        });
      } else {
        sub.userId = uid;
        sub.planTier = planTier;
        sub.dailyQuota = dailyQuota;
        sub.monthlyQuota = monthlyQuota;
        sub.priceMonthly = priceMonthly;
        sub.territory = primaryTerritory;
        sub.status = status;
        await sub.save();
      }

      user.isSubscribed = status === "active";
      await user.save();

      await AuditLog.create({
        title: "Lead Quota Subscription Updated",
        detail: `${email} set to ${planTier.toUpperCase()} (${status}, ${monthlyQuota}/mo leads).`,
        tag: "LEADS_PLAN",
        color: "green",
        actorEmail: session.user.email,
      });

      return NextResponse.json({
        success: true,
        item: JSON.parse(JSON.stringify(sub)),
      });
    }

    if (action === "upsert_coordinator_partner") {
      const status = ["pending_review", "approved", "active", "rejected"].includes(
        body.status
      )
        ? body.status
        : "active";
      const agreedSplit =
        typeof body.agreedSplit === "string" && body.agreedSplit.trim()
          ? body.agreedSplit.trim()
          : "70/30";

      let partner = await PartnerApplication.findOne({
        $or: [{ userId: uid }, { email }],
      });

      if (!partner) {
        partner = await PartnerApplication.create({
          userId: uid,
          fullName: user.fullname,
          whatsapp: user.mobile || "Pending WhatsApp",
          email,
          territory: primaryTerritory,
          experience: body.experience || "Verified Real Estate Coordinator",
          agreedSplit,
          status,
        });
      } else {
        partner.userId = uid;
        partner.status = status;
        partner.agreedSplit = agreedSplit;
        partner.territory = primaryTerritory;
        await partner.save();
      }

      user.agreedSplit = agreedSplit;
      await user.save();

      await AuditLog.create({
        title: "Coordinator Partner Updated",
        detail: `${email} coordinator status set to ${status} (${agreedSplit}).`,
        tag: "COORDINATOR_UPDATE",
        color: "amber",
        actorEmail: session.user.email,
      });

      return NextResponse.json({
        success: true,
        item: JSON.parse(JSON.stringify(partner)),
      });
    }

    if (action === "create_room_listing") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const neighborhood =
        typeof body.neighborhood === "string" ? body.neighborhood.trim() : "";
      const city: RoomCity = ["doha", "madeira", "dubai"].includes(body.city)
        ? body.city
        : "doha";
      const monthlyRent = Number(body.monthlyRent);

      if (!title || !neighborhood || !Number.isFinite(monthlyRent) || monthlyRent <= 0) {
        return NextResponse.json(
          { error: "Title, neighborhood, and positive monthly rent are required." },
          { status: 400 }
        );
      }

      const cityCode = city === "doha" ? "DOH" : city === "madeira" ? "MAD" : "DXB";
      const defaultCurrency =
        city === "doha" ? "QAR" : city === "madeira" ? "EUR" : "AED";

      const listing = await RoomListing.create({
        listingCode: genCode(`RM-${cityCode}`),
        ownerUserId: uid,
        ownerName: user.fullname,
        ownerEmail: email,
        ownerWhatsapp: user.mobile || body.whatsapp || "Pending",
        city,
        neighborhood,
        title,
        roomType: body.roomType || "Private Room",
        monthlyRent,
        currency: body.currency || defaultCurrency,
        commissionAgreed: body.commissionAgreed || "50% First Month Rent",
        status: body.status || "available",
        notes: body.notes || "",
      });

      await AuditLog.create({
        title: "Room Listing Added for Owner",
        detail: `${listing.listingCode} (${title}, ${city.toUpperCase()}) added for ${email}.`,
        tag: "ROOM_CREATE",
        color: "green",
        actorEmail: session.user.email,
      });

      return NextResponse.json({
        success: true,
        item: JSON.parse(JSON.stringify(listing)),
      });
    }

    return NextResponse.json({ error: "Unknown service action." }, { status: 400 });
  } catch (error) {
    console.error("POST /api/admin/users/[id]/services error:", error);
    return NextResponse.json(
      { error: "Failed to update user service." },
      { status: 500 }
    );
  }
}
