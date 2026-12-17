import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import RoomListing, { RoomCity } from "@/models/RoomListing";
import { PartnerApplication } from "@/models/PartnerApplication";
import { UserModel } from "@/models/User";
import AuditLog from "@/models/AuditLog";
import { sendNotification } from "@/lib/notifications";
import { generateSmartListingCode } from "@/lib/listingCode";
import { createNotionRecord, updateNotionRecord } from "@/lib/notionSync";
import { isStaffRole } from "@/types/enums";

function isCoordinatorRoleValue(role?: string | null): boolean {
  if (!role) return false;
  const r = role.toLowerCase();
  return (
    r === "coordinator" ||
    r === "partner" ||
    r === "broker partner" ||
    isStaffRole(role)
  );
}

async function resolveCoordinatorContext() {
  const session = await auth();
  if (!session?.user?.email) {
    return {
      authenticated: false,
      isCoordinator: false,
      isAdmin: false,
      session: null,
      dbUser: null,
      partnerApp: null,
    };
  }

  await connectToDatabase();
  const email = session.user.email.trim().toLowerCase();

  const [dbUser, partnerApp] = await Promise.all([
    UserModel.findOne({ email })
      .select("_id fullname email mobile role territories agreedSplit status")
      .lean(),
    PartnerApplication.findOne({
      $or: [
        { email },
        ...(session.user.id ? [{ userId: session.user.id }] : []),
      ],
    })
      .sort({ updatedAt: -1 })
      .lean(),
  ]);

  const roleEligible =
    isCoordinatorRoleValue(session.user.role) ||
    isCoordinatorRoleValue(dbUser?.role);
  const partnerApproved =
    partnerApp?.status === "approved" || partnerApp?.status === "active";
  const isAdmin =
    isStaffRole(session.user.role) || isStaffRole(dbUser?.role);

  return {
    authenticated: true,
    isCoordinator: roleEligible || partnerApproved,
    isAdmin,
    session,
    dbUser,
    partnerApp,
  };
}

export async function GET() {
  await connection();
  try {
    const ctx = await resolveCoordinatorContext();

    if (!ctx.authenticated || !ctx.session?.user?.email) {
      return NextResponse.json({
        authenticated: false,
        isCoordinator: false,
        isAdmin: false,
        partnerInfo: null,
        listings: [],
        summary: null,
      });
    }

    if (!ctx.isCoordinator) {
      return NextResponse.json({
        authenticated: true,
        isCoordinator: false,
        isAdmin: false,
        partnerInfo: ctx.partnerApp
          ? {
              status: ctx.partnerApp.status,
              territory: ctx.partnerApp.territory,
              agreedSplit: ctx.partnerApp.agreedSplit,
            }
          : null,
        listings: [],
        summary: null,
      });
    }

    const email = ctx.session.user.email.trim().toLowerCase();
    const userId = ctx.dbUser?._id
      ? String(ctx.dbUser._id)
      : ctx.session.user.id;

    const filter: Record<string, unknown> = ctx.isAdmin
      ? {
          $or: [
            { submittedByRole: "coordinator" as const },
            { coordinatorEmail: email },
            ...(userId ? [{ coordinatorUserId: userId }] : []),
          ],
        }
      : {
          $or: [
            { coordinatorEmail: email },
            ...(userId ? [{ coordinatorUserId: userId }] : []),
          ],
        };

    const listings = await RoomListing.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    const summary = listings.reduce(
      (acc, item) => {
        acc.totalSubmitted += 1;
        if (
          item.marketingStage === "marketing_organic" ||
          item.marketingStage === "marketing_paid_ads" ||
          item.marketingStage === "lead_filtered"
        ) {
          acc.inMarketing += 1;
        }
        if (item.marketingStage === "viewing_assigned" || item.status === "matched") {
          acc.viewingsAssigned += 1;
        }
        if (item.marketingStage === "deal_closed" || item.status === "closed") {
          acc.dealsClosed += 1;
        }
        const comm = Number(item.commissionAmount || 0);
        const share70 =
          Number(item.coordinatorShare70Amount || 0) || Math.round(comm * 0.7);
        const share30 =
          Number(item.platformShare30Amount || 0) || Math.max(0, comm - share70);
        acc.totalCommission += comm;
        acc.coordinatorShare70 += share70;
        acc.platformShare30 += share30;
        if (item.settlementStatus === "due_from_coordinator") {
          acc.platformDue30 += share30;
        }
        return acc;
      },
      {
        totalSubmitted: 0,
        inMarketing: 0,
        viewingsAssigned: 0,
        dealsClosed: 0,
        totalCommission: 0,
        coordinatorShare70: 0,
        platformShare30: 0,
        platformDue30: 0,
      }
    );

    const territory =
      ctx.partnerApp?.territory ||
      (ctx.dbUser?.territories && ctx.dbUser.territories[0]) ||
      "Qatar (Doha & Lusail)";

    return NextResponse.json({
      authenticated: true,
      isCoordinator: true,
      isAdmin: ctx.isAdmin,
      partnerInfo: {
        name:
          ctx.partnerApp?.fullName ||
          ctx.dbUser?.fullname ||
          ctx.session.user.name ||
          "Coordinator",
        email,
        whatsapp:
          ctx.partnerApp?.whatsapp || ctx.dbUser?.mobile || "",
        territory,
        agreedSplit:
          ctx.partnerApp?.agreedSplit || ctx.dbUser?.agreedSplit || "70/30",
        status: ctx.partnerApp?.status || "active",
      },
      listings: listings.map((item) => ({
        ...item,
        _id: String(item._id),
      })),
      summary,
    });
  } catch (err) {
    console.error("GET /api/coordinator/rooms error:", err);
    return NextResponse.json(
      { error: "Failed to load coordinator room listings." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();
  try {
    const ctx = await resolveCoordinatorContext();
    if (!ctx.authenticated || !ctx.session?.user?.email) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    if (!ctx.isCoordinator) {
      return NextResponse.json(
        {
          error:
            "Coordinator partner approval is required to submit field room listings.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      city = "doha",
      neighborhood,
      title,
      roomType = "Private Room",
      monthlyRent,
      currency,
      features = [],
      images = [],
      videoUrl = "",
      description = "",
      ownerName,
      ownerWhatsapp,
      ownerEmail = "",
      coordinatorWhatsapp = "",
      commissionAgreed = "50% First Month Rent (70/30 Coordinator Split)",
      notes = "",
    } = body;

    if (!title?.trim() || !neighborhood?.trim() || !monthlyRent) {
      return NextResponse.json(
        {
          error:
            "Title, neighborhood, and monthly rent are required.",
        },
        { status: 400 }
      );
    }

    const normalizedCity: RoomCity =
      city === "madeira" || city === "dubai" ? city : "doha";
    const resolvedCurrency =
      currency ||
      (normalizedCity === "doha"
        ? "QAR"
        : normalizedCity === "madeira"
        ? "EUR"
        : "AED");

    const cleanFeatures = Array.isArray(features)
      ? features.map((f) => String(f).trim()).filter(Boolean).slice(0, 20)
      : String(features || "")
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean);

    const cleanImages = Array.isArray(images)
      ? images.map((img) => String(img).trim()).filter(Boolean).slice(0, 12)
      : [];

    const coordinatorEmail = ctx.session.user.email.trim().toLowerCase();
    const coordinatorName =
      ctx.partnerApp?.fullName ||
      ctx.dbUser?.fullname ||
      ctx.session.user.name ||
      "Coordinator";
    const resolvedCoordinatorWhatsapp =
      String(coordinatorWhatsapp || "").trim() ||
      ctx.partnerApp?.whatsapp ||
      ctx.dbUser?.mobile ||
      "";
    const coordinatorUserId = ctx.dbUser?._id
      ? String(ctx.dbUser._id)
      : ctx.session.user.id;

    const listingCode = await generateSmartListingCode(
      normalizedCity,
      neighborhood
    );

    const created = await RoomListing.create({
      listingCode,
      submittedByRole: "coordinator",
      coordinatorUserId,
      coordinatorName,
      coordinatorEmail,
      coordinatorWhatsapp: resolvedCoordinatorWhatsapp,
      ownerName: ownerName ? String(ownerName).trim() : "",
      ownerEmail: ownerEmail ? String(ownerEmail).trim().toLowerCase() : "",
      ownerWhatsapp: ownerWhatsapp ? String(ownerWhatsapp).trim() : "",
      city: normalizedCity,
      neighborhood: neighborhood.trim(),
      title: title.trim(),
      roomType: String(roomType || "Private Room").trim(),
      description: String(description || "").trim(),
      features: cleanFeatures,
      images: cleanImages,
      videoUrl: String(videoUrl || "").trim(),
      monthlyRent: Number(monthlyRent),
      currency: resolvedCurrency,
      commissionAgreed: String(commissionAgreed).trim(),
      commissionAmount: 0,
      coordinatorShare70Amount: 0,
      platformShare30Amount: 0,
      commissionStatus: "unpaid",
      settlementStatus: "pending",
      marketingStage: "pending_review",
      status: "pending_review",
      notes: String(notes || "").trim(),
    });

    await AuditLog.create({
      title: `Coordinator Room Submitted: [${listingCode}]`,
      detail: `${coordinatorName} (${coordinatorEmail}) submitted ${created.title} in ${created.neighborhood} (${created.city.toUpperCase()}) at ${created.monthlyRent} ${created.currency}/mo with ${cleanImages.length} photos.`,
      tag: "COORD_ROOM",
      color: "emerald",
      actorEmail: coordinatorEmail,
    });

    try {
      await sendNotification({
        title: `New Coordinator Room Listing [${listingCode}]`,
        source: "Coordinator",
        details: {
          "Listing Code": listingCode,
          "Coordinator": coordinatorName,
          "Coordinator WA": resolvedCoordinatorWhatsapp || "Not set",
          "City Hub": normalizedCity.toUpperCase(),
          "Neighborhood": created.neighborhood,
          "Room Title": created.title,
          "Monthly Rent": `${created.monthlyRent} ${created.currency}/mo`,
          "Photos Attached": `${cleanImages.length} photo(s)`,
          "Video Link": created.videoUrl || "None",
          "Owner Reference":
            created.ownerName || "Protected (Coordinator Managed)",
        },
      });
    } catch (notifErr) {
      console.warn("[POST /api/coordinator/rooms] Notification error:", notifErr);
    }

    // Real-time Notion CRM sync
    try {
      const featureLine =
        cleanFeatures.length > 0 ? `Features: ${cleanFeatures.join(", ")}` : "";
      const photoLines =
        cleanImages.length > 0
          ? `Photos (${cleanImages.length}):\n${cleanImages.join("\n")}`
          : "No photos attached";
      const combinedNotes = [
        `Coordinator: ${coordinatorName} (${resolvedCoordinatorWhatsapp || coordinatorEmail})`,
        created.ownerName ? `Owner Ref: ${created.ownerName}` : "",
        featureLine,
        created.description ? `Details: ${created.description}` : "",
        photoLines,
      ]
        .filter(Boolean)
        .join("\n");

      const notionPageId = await createNotionRecord({
        ticketId: listingCode,
        fullName: `${listingCode} | ${created.title}`,
        whatsapp: resolvedCoordinatorWhatsapp,
        territory:
          normalizedCity === "doha"
            ? "Doha Qatar"
            : normalizedCity === "madeira"
            ? "Madeira Portugal"
            : "Dubai UAE",
        category: "Coordinator Partner",
        microZone: created.neighborhood,
        propertyType: created.roomType,
        budget: created.monthlyRent,
        videoUrl: created.videoUrl,
        notes: combinedNotes,
        source: "Partner Portal",
      });

      if (notionPageId) {
        await RoomListing.findByIdAndUpdate(created._id, {
          $set: { notionPageId },
        });
      }
    } catch (notionErr) {
      console.warn("[POST /api/coordinator/rooms] Notion sync error:", notionErr);
    }

    return NextResponse.json({
      success: true,
      listing: {
        ...created.toObject(),
        _id: String(created._id),
      },
      message: `Room listing ${listingCode} submitted for marketing review.`,
    });
  } catch (err) {
    console.error("POST /api/coordinator/rooms error:", err);
    return NextResponse.json(
      { error: "Failed to submit coordinator room listing." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const ctx = await resolveCoordinatorContext();
    if (!ctx.authenticated || !ctx.session?.user?.email) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }
    if (!ctx.isCoordinator) {
      return NextResponse.json({ error: "Access restricted." }, { status: 403 });
    }

    const body = await request.json();
    const {
      id,
      action,
      leadRef,
      outcome,
      title,
      neighborhood,
      roomType,
      monthlyRent,
      features,
      images,
      videoUrl,
      description,
      notes,
      markDealClosed,
      commissionAmount,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Listing id is required." },
        { status: 400 }
      );
    }

    const existing = await RoomListing.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const email = ctx.session.user.email.trim().toLowerCase();
    const userId = ctx.dbUser?._id
      ? String(ctx.dbUser._id)
      : ctx.session.user.id;
    const ownsListing =
      existing.coordinatorEmail === email ||
      (userId && existing.coordinatorUserId === userId);

    if (!ctx.isAdmin && !ownsListing) {
      return NextResponse.json(
        { error: "You can only update your own submitted listings." },
        { status: 403 }
      );
    }

    if (action === "updateLeadOutcome" && leadRef && outcome) {
      const targetLead = (existing.assignedLeads || []).find(
        (l) => l.leadRef === leadRef
      );
      if (!targetLead) {
        return NextResponse.json(
          { error: "Assigned tenant lead reference not found." },
          { status: 404 }
        );
      }

      if (outcome === "not_closed") {
        targetLead.outcome = "not_closed";
        targetLead.closedAt = new Date();
        const stillActive = (existing.assignedLeads || []).some(
          (l) => l.leadRef !== leadRef && l.outcome === "viewing_sent"
        );
        if (!stillActive && existing.status !== "closed") {
          existing.marketingStage = "lead_filtered";
          existing.status = "available";
          existing.matchedSeekerName = "";
          existing.matchedSeekerWhatsapp = "";
        }
        await existing.save();

        await AuditLog.create({
          title: `Lead Ended (Not Closed): [${existing.listingCode}]`,
          detail: `${email} marked tenant lead ${targetLead.tenantName} (${leadRef}) as Not Closed. Journey ended cleanly.`,
          tag: "LEAD_ENDED",
          color: "amber",
          actorEmail: email,
        });

        return NextResponse.json({
          success: true,
          listing: { ...existing.toObject(), _id: String(existing._id) },
        });
      }

      if (outcome === "deal_closed") {
        const totalComm = Number(
          commissionAmount ?? existing.commissionAmount ?? 0
        );
        const coord70 = Math.round(totalComm * 0.7);
        const plat30 = Math.max(0, totalComm - coord70);
        targetLead.outcome = "deal_closed";
        targetLead.closedAt = new Date();
        existing.matchedSeekerName = targetLead.tenantName;
        existing.matchedSeekerWhatsapp = targetLead.tenantWhatsapp;
        existing.marketingStage = "deal_closed";
        existing.status = "closed";
        existing.commissionAmount = totalComm;
        existing.coordinatorShare70Amount = coord70;
        existing.platformShare30Amount = plat30;
        existing.settlementStatus = "due_from_coordinator";
        await existing.save();

        if (existing.notionPageId) {
          await updateNotionRecord(existing.notionPageId, {
            status: "Deal Closed",
            commissionQar: totalComm,
          }).catch(() => {});
        }

        await AuditLog.create({
          title: `Coordinator Closed Deal: [${existing.listingCode}]`,
          detail: `${email} closed ${existing.title} with tenant ${targetLead.tenantName} (${leadRef}). Fee: ${totalComm} ${existing.currency} | 30% Due: ${plat30} ${existing.currency}.`,
          tag: "DEAL_CLOSE",
          color: "emerald",
          actorEmail: email,
        });

        return NextResponse.json({
          success: true,
          listing: { ...existing.toObject(), _id: String(existing._id) },
        });
      }
    }

    const updateFields: Record<string, unknown> = {};
    if (title !== undefined) updateFields.title = String(title).trim();
    if (neighborhood !== undefined) updateFields.neighborhood = String(neighborhood).trim();
    if (roomType !== undefined) updateFields.roomType = String(roomType).trim();
    if (monthlyRent !== undefined) updateFields.monthlyRent = Number(monthlyRent);
    if (Array.isArray(features)) updateFields.features = features.map((f) => String(f).trim()).filter(Boolean);
    if (Array.isArray(images)) updateFields.images = images.map((i) => String(i).trim()).filter(Boolean);
    if (videoUrl !== undefined) updateFields.videoUrl = String(videoUrl).trim();
    if (description !== undefined) updateFields.description = String(description).trim();
    if (notes !== undefined) updateFields.notes = String(notes).trim();

    if (markDealClosed) {
      const totalComm = Number(commissionAmount ?? existing.commissionAmount ?? 0);
      const coord70 = Math.round(totalComm * 0.7);
      const plat30 = Math.max(0, totalComm - coord70);
      updateFields.marketingStage = "deal_closed";
      updateFields.status = "closed";
      updateFields.commissionAmount = totalComm;
      updateFields.coordinatorShare70Amount = coord70;
      updateFields.platformShare30Amount = plat30;
      updateFields.settlementStatus = "due_from_coordinator";
    }

    const updated = await RoomListing.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true }
    ).lean();

    if (markDealClosed && updated) {
      if (updated.notionPageId) {
        await updateNotionRecord(updated.notionPageId, {
          status: "Deal Closed",
          commissionQar: updated.commissionAmount,
        }).catch(() => {});
      }
      await AuditLog.create({
        title: `Coordinator Reported Closed Deal: [${updated.listingCode}]`,
        detail: `${email} marked ${updated.title} closed. Total Owner Commission: ${updated.commissionAmount} ${updated.currency} | 30% PropGrower Share Due: ${updated.platformShare30Amount} ${updated.currency}.`,
        tag: "DEAL_CLOSE",
        color: "amber",
        actorEmail: email,
      });
    }

    return NextResponse.json({
      success: true,
      listing: updated ? { ...updated, _id: String(updated._id) } : null,
    });
  } catch (err) {
    console.error("PATCH /api/coordinator/rooms error:", err);
    return NextResponse.json(
      { error: "Failed to update coordinator listing." },
      { status: 500 }
    );
  }
}
