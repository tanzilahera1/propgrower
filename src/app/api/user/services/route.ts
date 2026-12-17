import { NextResponse } from "next/server";
import { connection } from "next/server";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import UserModel from "@/models/User";
import { TemplateOrder } from "@/models/TemplateOrder";
import Subscription from "@/models/Subscription";
import AgencyProperty from "@/models/AgencyProperty";
import PartnerApplication from "@/models/PartnerApplication";
import RoomListing from "@/models/RoomListing";
import { UserRole, isStaffRole } from "@/types/enums";

export async function GET() {
  await connection();
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({
        authenticated: false,
        isStaff: false,
        services: {
          leads: false,
          stays: false,
          coordinator: false,
          templates: false,
          rooms: false,
        },
        counts: {
          templateOrders: 0,
          verifiedTemplates: 0,
          agencyProperties: 0,
          coordinatorRooms: 0,
          ownerRooms: 0,
        },
        userMeta: null,
      });
    }

    await connectToDatabase();
    const email = session.user.email.trim().toLowerCase();

    const dbUser = await UserModel.findOne({ email })
      .select(
        "_id fullname email mobile role accountType territories hasAllTemplatesAccessPass isSubscribed agreedSplit"
      )
      .lean();

    const uid = dbUser?._id ? String(dbUser._id) : session.user.id || "";
    const resolvedRole = dbUser?.role || session.user.role || UserRole.USER;
    const roleLower = String(resolvedRole).toLowerCase();
    const isStaff = isStaffRole(resolvedRole);

    const [
      templateOrders,
      subscription,
      agencyCount,
      partnerApp,
      coordinatorRoomsCount,
      ownerRoomsCount,
    ] = await Promise.all([
      TemplateOrder.find({
        $or: [
          ...(uid ? [{ userId: uid }] : []),
          { "customerInfo.email": email },
        ],
        status: { $in: ["pending", "verified"] },
      })
        .select("status orderType")
        .lean(),
      Subscription.findOne({
        $or: [...(uid ? [{ userId: uid }] : []), { email }],
      })
        .select("planTier status dailyQuota monthlyQuota territory")
        .lean(),
      AgencyProperty.countDocuments({
        $or: [...(uid ? [{ ownerUserId: uid }] : []), { ownerEmail: email }],
      }),
      PartnerApplication.findOne({
        $or: [...(uid ? [{ userId: uid }] : []), { email }],
      })
        .sort({ updatedAt: -1 })
        .select("status territory agreedSplit")
        .lean(),
      RoomListing.countDocuments({
        $or: [
          ...(uid ? [{ coordinatorUserId: uid }] : []),
          { coordinatorEmail: email },
        ],
      }),
      RoomListing.countDocuments({
        $or: [...(uid ? [{ ownerUserId: uid }] : []), { ownerEmail: email }],
      }),
    ]);

    const hasTemplates =
      Boolean(dbUser?.hasAllTemplatesAccessPass) || templateOrders.length > 0;
    const verifiedTemplates = templateOrders.filter(
      (o) => o.status === "verified"
    ).length;

    const hasLeads =
      Boolean(subscription) ||
      Boolean(dbUser?.isSubscribed) ||
      roleLower === "broker" ||
      roleLower === "broker partner";

    const hasStays = agencyCount > 0 || roleLower === "stay_host";

    const hasCoordinator =
      isStaff ||
      roleLower === "coordinator" ||
      roleLower === "partner" ||
      partnerApp?.status === "approved" ||
      partnerApp?.status === "active" ||
      coordinatorRoomsCount > 0;

    const hasRooms = ownerRoomsCount > 0 || roleLower === "property_owner";

    return NextResponse.json({
      authenticated: true,
      isStaff,
      services: {
        leads: hasLeads,
        stays: hasStays,
        coordinator: hasCoordinator,
        templates: hasTemplates,
        rooms: hasRooms,
      },
      counts: {
        templateOrders: templateOrders.length,
        verifiedTemplates,
        hasAllTemplatesPass: Boolean(dbUser?.hasAllTemplatesAccessPass),
        agencyProperties: agencyCount,
        coordinatorRooms: coordinatorRoomsCount,
        ownerRooms: ownerRoomsCount,
      },
      userMeta: {
        fullname: dbUser?.fullname || session.user.name || "",
        email,
        role: resolvedRole,
        territories: dbUser?.territories || [],
        partnerTerritory: partnerApp?.territory || "",
        agreedSplit:
          partnerApp?.agreedSplit || dbUser?.agreedSplit || "70/30",
        subscriptionPlan: subscription?.planTier || null,
        subscriptionStatus: subscription?.status || null,
        monthlyQuota: subscription?.monthlyQuota || 0,
      },
    });
  } catch (err) {
    console.error("GET /api/user/services error:", err);
    return NextResponse.json(
      { error: "Failed to resolve user services." },
      { status: 500 }
    );
  }
}
