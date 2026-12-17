import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireStaffSession } from "@/lib/adminAuth";
import RoomListing, {
  RoomCity,
  RoomListingStatus,
  RoomMarketingStage,
} from "@/models/RoomListing";
import Lead from "@/models/Lead";
import UserModel from "@/models/User";
import AuditLog from "@/models/AuditLog";
import { generateUserId } from "@/lib/generateUserId";
import { generateSmartListingCode } from "@/lib/listingCode";
import { createNotionRecord, updateNotionRecord } from "@/lib/notionSync";
import { AccountType, UserRole } from "@/types/enums";

export async function GET(request: NextRequest) {
  await connection();
  const { unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city");
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const filter: Record<string, unknown> = {};
    if (city && ["doha", "madeira", "dubai"].includes(city)) {
      filter.city = city;
    }
    if (
      status &&
      ["pending_review", "available", "matched", "closed"].includes(status)
    ) {
      filter.status = status;
    }
    if (search) {
      filter.$or = [
        { listingCode: { $regex: search, $options: "i" } },
        { title: { $regex: search, $options: "i" } },
        { neighborhood: { $regex: search, $options: "i" } },
        { ownerName: { $regex: search, $options: "i" } },
        { ownerEmail: { $regex: search, $options: "i" } },
        { ownerWhatsapp: { $regex: search, $options: "i" } },
        { coordinatorName: { $regex: search, $options: "i" } },
        { coordinatorEmail: { $regex: search, $options: "i" } },
        { coordinatorWhatsapp: { $regex: search, $options: "i" } },
      ];
    }

    const [listings, allStatsDocs, seekerDemands] = await Promise.all([
      RoomListing.find(filter).sort({ createdAt: -1 }).limit(300).lean(),
      RoomListing.find({})
        .select(
          "city status submittedByRole commissionAmount commissionStatus platformShare30Amount settlementStatus"
        )
        .lean(),
      Lead.find({ leadCategory: "room_rental" })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
    ]);

    const summary = {
      total: allStatsDocs.length,
      dohaCount: allStatsDocs.filter((r) => r.city === "doha").length,
      available: allStatsDocs.filter((r) => r.status === "available").length,
      matched: allStatsDocs.filter((r) => r.status === "matched").length,
      pendingReview: allStatsDocs.filter((r) => r.status === "pending_review").length,
      coordinatorSubmitted: allStatsDocs.filter(
        (r) => r.submittedByRole === "coordinator"
      ).length,
      openSeekers: seekerDemands.filter((l) => l.status !== "closed").length,
      commissionEarned: allStatsDocs
        .filter((r) => r.commissionStatus === "paid")
        .reduce((acc, r) => acc + (r.commissionAmount || 0), 0),
    };

    return NextResponse.json({
      success: true,
      listings: JSON.parse(JSON.stringify(listings)),
      seekerDemands: JSON.parse(JSON.stringify(seekerDemands)),
      summary,
    });
  } catch (error) {
    console.error("GET /api/admin/rooms error:", error);
    return NextResponse.json(
      { error: "Failed to load Find-Room data." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const body = await request.json();
    const city: RoomCity = ["doha", "madeira", "dubai"].includes(body.city)
      ? body.city
      : "doha";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const neighborhood =
      typeof body.neighborhood === "string" ? body.neighborhood.trim() : "";
    const ownerName =
      typeof body.ownerName === "string" ? body.ownerName.trim() : "";
    const ownerEmail =
      typeof body.ownerEmail === "string"
        ? body.ownerEmail.trim().toLowerCase()
        : "";
    const ownerWhatsapp =
      typeof body.ownerWhatsapp === "string" ? body.ownerWhatsapp.trim() : "";
    const monthlyRent = Number(body.monthlyRent);

    if (!title || !neighborhood || !ownerName || !ownerWhatsapp || !Number.isFinite(monthlyRent) || monthlyRent <= 0) {
      return NextResponse.json(
        { error: "Owner details, city, neighborhood, title, and valid rent are required." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let ownerUserId: string | undefined;
    if (ownerEmail) {
      let ownerUser = await UserModel.findOne({ email: ownerEmail });
      const cityLabel =
        city === "doha" ? "Doha" : city === "madeira" ? "Madeira" : "Dubai";
      if (!ownerUser) {
        const userId = await generateUserId();
        const mobileExists = await UserModel.findOne({ mobile: ownerWhatsapp }).select("_id");
        ownerUser = await UserModel.create({
          userId,
          fullname: ownerName,
          email: ownerEmail,
          mobile: mobileExists ? undefined : ownerWhatsapp,
          role: UserRole.PROPERTY_OWNER,
          accountType: AccountType.VERIFIED,
          territories: [cityLabel],
          status: "Active",
        });
      }
      ownerUserId = String(ownerUser._id);
    }

    const defaultCurrency =
      city === "doha" ? "QAR" : city === "madeira" ? "EUR" : "AED";

    const listingCode = await generateSmartListingCode(city, neighborhood);

    const created = await RoomListing.create({
      listingCode,
      ownerUserId,
      ownerName,
      ownerEmail: ownerEmail || undefined,
      ownerWhatsapp,
      city,
      neighborhood,
      title,
      roomType: body.roomType || "Private Room",
      monthlyRent,
      currency: body.currency || defaultCurrency,
      commissionAgreed: body.commissionAgreed || "50% First Month Rent",
      commissionAmount: Number(body.commissionAmount) || 0,
      commissionStatus: body.commissionStatus || "unpaid",
      status: body.status || "available",
      notes: typeof body.notes === "string" ? body.notes.trim() : undefined,
    });

    await AuditLog.create({
      title: "Room Listing Created",
      detail: `${created.listingCode} (${created.title}, ${city.toUpperCase()}) added by ${session.user.email}.`,
      tag: "ROOM_CREATED",
      color: "green",
      actorEmail: session.user.email,
    });

    try {
      const notionPageId = await createNotionRecord({
        ticketId: created.listingCode,
        fullName: `${created.listingCode} | ${created.title}`,
        whatsapp: ownerWhatsapp,
        territory:
          city === "doha"
            ? "Doha Qatar"
            : city === "madeira"
            ? "Madeira Portugal"
            : "Dubai UAE",
        category: "Owner Listing",
        microZone: neighborhood,
        propertyType: created.roomType,
        budget: monthlyRent,
        notes: created.notes || `Staff-created listing (${created.listingCode})`,
        source: "Staff Entry",
      });
      if (notionPageId) {
        await RoomListing.findByIdAndUpdate(created._id, {
          $set: { notionPageId },
        });
      }
    } catch {
      // Non-blocking Notion sync
    }

    return NextResponse.json(
      { success: true, listing: JSON.parse(JSON.stringify(created)) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/rooms error:", error);
    return NextResponse.json(
      { error: "Failed to create room listing." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Listing ID required." }, { status: 400 });
    }

    await connectToDatabase();
    const listing = await RoomListing.findById(id);
    if (!listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    if (body.action === "dispatchLead") {
      const tName = typeof body.tenantName === "string" ? body.tenantName.trim() : "";
      const tWa = typeof body.tenantWhatsapp === "string" ? body.tenantWhatsapp.trim() : "";
      if (!tName || !tWa) {
        return NextResponse.json(
          { error: "Tenant name and WhatsApp are required to dispatch lead." },
          { status: 400 }
        );
      }
      const nextNum = (listing.assignedLeads?.length || 0) + 1;
      const leadRef = `${listing.listingCode}-L${String(nextNum).padStart(2, "0")}`;
      listing.assignedLeads = listing.assignedLeads || [];
      listing.assignedLeads.push({
        leadRef,
        tenantName: tName,
        tenantWhatsapp: tWa,
        leadId: typeof body.matchedLeadId === "string" ? body.matchedLeadId.trim() : undefined,
        notes: typeof body.leadNotes === "string" ? body.leadNotes.trim() : undefined,
        outcome: "viewing_sent",
        assignedAt: new Date(),
      });
      listing.matchedSeekerName = tName;
      listing.matchedSeekerWhatsapp = tWa;
      listing.marketingStage = "viewing_assigned";
      listing.status = "matched";
      if (typeof body.coordinatorWhatsapp === "string" && body.coordinatorWhatsapp.trim()) {
        listing.coordinatorWhatsapp = body.coordinatorWhatsapp.trim();
      }
      await listing.save();

      if (listing.notionPageId) {
        await updateNotionRecord(listing.notionPageId, {
          status: "Viewing Scheduled",
        }).catch(() => {});
      }

      await AuditLog.create({
        title: `Filtered Lead Dispatched: [${listing.listingCode}] -> ${leadRef}`,
        detail: `${session.user.email} dispatched ${tName} (${tWa}) to ${listing.listingCode}.`,
        tag: "LEAD_DISPATCH",
        color: "blue",
        actorEmail: session.user.email,
      });

      return NextResponse.json({
        success: true,
        listing: JSON.parse(JSON.stringify(listing)),
      });
    }

    if (body.action === "updateLeadOutcome" && body.leadRef && body.outcome) {
      const target = (listing.assignedLeads || []).find(
        (l) => l.leadRef === body.leadRef
      );
      if (!target) {
        return NextResponse.json(
          { error: "Lead reference not found on this listing." },
          { status: 404 }
        );
      }
      if (body.outcome === "not_closed") {
        target.outcome = "not_closed";
        target.closedAt = new Date();
        const hasOtherOpen = (listing.assignedLeads || []).some(
          (l) => l.leadRef !== body.leadRef && l.outcome === "viewing_sent"
        );
        if (!hasOtherOpen && listing.status !== "closed") {
          listing.marketingStage = "lead_filtered";
          listing.status = "available";
          listing.matchedSeekerName = "";
          listing.matchedSeekerWhatsapp = "";
        }
        await listing.save();
        return NextResponse.json({
          success: true,
          listing: JSON.parse(JSON.stringify(listing)),
        });
      }
      if (body.outcome === "deal_closed") {
        const totalComm = Number(body.commissionAmount ?? listing.commissionAmount ?? 0);
        const coord70 = Math.round(totalComm * 0.7);
        const plat30 = Math.max(0, totalComm - coord70);
        target.outcome = "deal_closed";
        target.closedAt = new Date();
        listing.matchedSeekerName = target.tenantName;
        listing.matchedSeekerWhatsapp = target.tenantWhatsapp;
        listing.marketingStage = "deal_closed";
        listing.status = "closed";
        listing.commissionAmount = totalComm;
        listing.coordinatorShare70Amount = coord70;
        listing.platformShare30Amount = plat30;
        listing.settlementStatus = "due_from_coordinator";
        await listing.save();
        if (listing.notionPageId) {
          await updateNotionRecord(listing.notionPageId, {
            status: "Deal Closed",
            commissionQar: totalComm,
          }).catch(() => {});
        }
        return NextResponse.json({
          success: true,
          listing: JSON.parse(JSON.stringify(listing)),
        });
      }
    }

    if (
      typeof body.status === "string" &&
      ["pending_review", "available", "matched", "closed"].includes(body.status)
    ) {
      listing.status = body.status as RoomListingStatus;
    }
    if (
      typeof body.marketingStage === "string" &&
      [
        "pending_review",
        "marketing_organic",
        "marketing_paid_ads",
        "lead_filtered",
        "viewing_assigned",
        "deal_closed",
        "archived",
      ].includes(body.marketingStage)
    ) {
      listing.marketingStage = body.marketingStage as RoomMarketingStage;
    }
    if (typeof body.matchedSeekerName === "string") {
      listing.matchedSeekerName = body.matchedSeekerName.trim();
      if (
        listing.matchedSeekerName &&
        !body.marketingStage &&
        listing.marketingStage !== "deal_closed"
      ) {
        listing.marketingStage = "viewing_assigned";
      }
    }
    if (typeof body.matchedSeekerWhatsapp === "string") {
      listing.matchedSeekerWhatsapp = body.matchedSeekerWhatsapp.trim();
    }
    if (typeof body.coordinatorWhatsapp === "string") {
      listing.coordinatorWhatsapp = body.coordinatorWhatsapp.trim();
    }
    if (typeof body.matchedLeadId === "string" && body.matchedLeadId.trim()) {
      listing.matchedLeadId = body.matchedLeadId.trim();
      await Lead.findByIdAndUpdate(listing.matchedLeadId, {
        status: "closed",
        feedbackStatus: "deal_closed",
      }).catch(() => {});
    }
    if (body.commissionAmount !== undefined) {
      const totalComm = Number(body.commissionAmount) || 0;
      const coord70 = Math.round(totalComm * 0.7);
      const plat30 = Math.max(0, totalComm - coord70);
      listing.commissionAmount = totalComm;
      listing.coordinatorShare70Amount = coord70;
      listing.platformShare30Amount = plat30;
    }
    if (
      typeof body.commissionStatus === "string" &&
      ["unpaid", "invoiced", "paid"].includes(body.commissionStatus)
    ) {
      listing.commissionStatus = body.commissionStatus as
        | "unpaid"
        | "invoiced"
        | "paid";
    }
    if (
      typeof body.settlementStatus === "string" &&
      ["pending", "due_from_coordinator", "settled"].includes(body.settlementStatus)
    ) {
      listing.settlementStatus = body.settlementStatus as
        | "pending"
        | "due_from_coordinator"
        | "settled";
    }
    if (typeof body.notes === "string") {
      listing.notes = body.notes.trim();
    }

    await listing.save();

    if (listing.notionPageId) {
      const notionStatus =
        listing.marketingStage === "deal_closed" || listing.status === "closed"
          ? "Deal Closed"
          : listing.marketingStage === "viewing_assigned" || listing.status === "matched"
          ? "Viewing Scheduled"
          : listing.marketingStage === "lead_filtered"
          ? "Qualified"
          : undefined;
      if (notionStatus || listing.commissionAmount > 0) {
        await updateNotionRecord(listing.notionPageId, {
          status: notionStatus,
          commissionQar: listing.commissionAmount || undefined,
        }).catch(() => {});
      }
    }

    await AuditLog.create({
      title: "Room Listing Updated",
      detail: `${listing.listingCode} updated -> status: ${listing.status}, commission: ${listing.commissionAmount} (${listing.commissionStatus}).`,
      tag: "ROOM_UPDATED",
      color: listing.status === "matched" ? "green" : "amber",
      actorEmail: session.user.email,
    });

    return NextResponse.json({
      success: true,
      listing: JSON.parse(JSON.stringify(listing)),
    });
  } catch (error) {
    console.error("PATCH /api/admin/rooms error:", error);
    return NextResponse.json(
      { error: "Failed to update room listing." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Listing ID required." }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await RoomListing.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    await AuditLog.create({
      title: "Room Listing Removed",
      detail: `Removed room listing ${deleted.listingCode} (${deleted.title}).`,
      tag: "ROOM_DELETED",
      color: "red",
      actorEmail: session.user.email,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/rooms error:", error);
    return NextResponse.json(
      { error: "Failed to delete listing." },
      { status: 500 }
    );
  }
}
