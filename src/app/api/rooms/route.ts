import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import RoomListing, { RoomCity } from "@/models/RoomListing";
import UserModel from "@/models/User";
import { generateUserId } from "@/lib/generateUserId";
import { generateSmartListingCode } from "@/lib/listingCode";
import { AccountType, UserRole } from "@/types/enums";
import { sendNotification } from "@/lib/notifications";

export async function GET(request: NextRequest) {
  await connection();

  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city");

    const filter: Record<string, unknown> = { status: "available" };
    if (city && ["doha", "madeira", "dubai"].includes(city)) {
      filter.city = city;
    }

    const listings = await RoomListing.find(filter)
      .select(
        "listingCode city neighborhood title roomType monthlyRent currency createdAt"
      )
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();

    return NextResponse.json({
      success: true,
      listings: JSON.parse(JSON.stringify(listings)),
    });
  } catch (error) {
    console.error("GET /api/rooms error:", error);
    return NextResponse.json(
      { error: "Failed to load room listings." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();

  try {
    const body = await request.json();
    const city: RoomCity = ["doha", "madeira", "dubai"].includes(body.city)
      ? body.city
      : "doha";
    const ownerName =
      typeof body.ownerName === "string" ? body.ownerName.trim() : "";
    const ownerEmail =
      typeof body.ownerEmail === "string"
        ? body.ownerEmail.trim().toLowerCase()
        : "";
    const ownerWhatsapp =
      typeof body.ownerWhatsapp === "string" ? body.ownerWhatsapp.trim() : "";
    const neighborhood =
      typeof body.neighborhood === "string" ? body.neighborhood.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const roomType =
      typeof body.roomType === "string" && body.roomType.trim()
        ? body.roomType.trim()
        : "Private Room";
    const monthlyRent = Number(body.monthlyRent);

    if (
      !ownerName ||
      !ownerWhatsapp ||
      !neighborhood ||
      !title ||
      !Number.isFinite(monthlyRent) ||
      monthlyRent <= 0
    ) {
      return NextResponse.json(
        { error: "Please complete all required room & contact fields." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let ownerUserId: string | undefined;
    const cityLabel =
      city === "doha" ? "Doha" : city === "madeira" ? "Madeira" : "Dubai";
    if (ownerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
      let existingUser = await UserModel.findOne({ email: ownerEmail });
      if (!existingUser) {
        const userId = await generateUserId();
        const phoneTaken = await UserModel.findOne({
          mobile: ownerWhatsapp,
        }).select("_id");
        existingUser = await UserModel.create({
          userId,
          fullname: ownerName,
          email: ownerEmail,
          mobile: phoneTaken ? undefined : ownerWhatsapp,
          role: UserRole.PROPERTY_OWNER,
          accountType: AccountType.FREE,
          territories: [cityLabel],
          status: "Active",
        });
      }
      ownerUserId = String(existingUser._id);
    }

    const listingCode = await generateSmartListingCode(city, neighborhood);
    const defaultCurrency =
      city === "doha" ? "QAR" : city === "madeira" ? "EUR" : "AED";

    const created = await RoomListing.create({
      listingCode,
      ownerUserId,
      ownerName,
      ownerEmail: ownerEmail || undefined,
      ownerWhatsapp,
      city,
      neighborhood,
      title,
      roomType,
      monthlyRent,
      currency: body.currency || defaultCurrency,
      commissionAgreed: "50% First Month Rent",
      status: "pending_review",
      notes: typeof body.notes === "string" ? body.notes.trim() : undefined,
    });

    try {
      await sendNotification({
        title: `New Owner Room Listing [${listingCode}]`,
        source: "Lead",
        details: {
          "Listing Code": listingCode,
          City: cityLabel,
          Area: neighborhood,
          Room: `${title} (${roomType})`,
          Rent: `${monthlyRent} ${created.currency}/mo`,
          Owner: ownerName,
          WhatsApp: ownerWhatsapp,
          Email: ownerEmail || "Not provided",
        },
      });
    } catch (err) {
      console.warn("Room notification warning:", err);
    }

    return NextResponse.json(
      {
        success: true,
        listingCode: created.listingCode,
        message: "Room listing submitted for review!",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/rooms error:", error);
    return NextResponse.json(
      { error: "Failed to submit room listing." },
      { status: 500 }
    );
  }
}
