import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { requireStaffSession } from "@/lib/adminAuth";
import {
  TemplateOrder,
  TemplatePaymentMethod,
} from "@/models/TemplateOrder";
import { TemplateProduct } from "@/models/TemplateProduct";
import UserModel from "@/models/User";
import AuditLog from "@/models/AuditLog";
import { generateUserId } from "@/lib/generateUserId";
import { AccountType, UserRole } from "@/types/enums";
import { ITemplateProductClient } from "@/types/template";

const ALLOWED_METHODS: TemplatePaymentMethod[] = [
  "manual-bkash",
  "manual-nagad",
  "manual-rocket",
];

function generateAdminOrderId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const ts = Date.now().toString(36).slice(-2).toUpperCase();
  return `PGL-ADM-${yy}${mm}${dd}-${ts}${rand}`;
}

export async function GET(request: NextRequest) {
  await connection();
  const { unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const orderType = searchParams.get("orderType");
    const search = searchParams.get("search")?.trim();

    const filter: Record<string, unknown> = {};
    if (status && ["pending", "verified", "rejected"].includes(status)) {
      filter.status = status;
    }
    if (
      orderType &&
      ["single-template", "all-templates-pass"].includes(orderType)
    ) {
      filter.orderType = orderType;
    }
    if (search) {
      filter.$or = [
        { orderId: { $regex: search, $options: "i" } },
        { productTitle: { $regex: search, $options: "i" } },
        { "customerInfo.name": { $regex: search, $options: "i" } },
        { "customerInfo.email": { $regex: search, $options: "i" } },
        { "customerInfo.phone": { $regex: search, $options: "i" } },
        { "manualPaymentInfo.transactionId": { $regex: search, $options: "i" } },
        { "manualPaymentInfo.paymentNumber": { $regex: search, $options: "i" } },
      ];
    }

    const [orders, summaryAgg, catalogOptions] = await Promise.all([
      TemplateOrder.find(filter).sort({ createdAt: -1 }).limit(300).lean(),
      TemplateOrder.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalBDT: {
              $sum: {
                $cond: [{ $eq: ["$currency", "BDT"] }, "$amount", 0],
              },
            },
          },
        },
      ]),
      TemplateProduct.find({ category: "website" as ITemplateProductClient["category"] })
        .select("slug title regularPriceUSD salePriceUSD salePriceBDT")
        .sort({ featured: -1, title: 1 })
        .lean(),
    ]);

    const summary = {
      total: 0,
      pending: 0,
      verified: 0,
      rejected: 0,
      verifiedRevenueBDT: 0,
      allPassCount: 0,
    };

    for (const row of summaryAgg) {
      summary.total += row.count || 0;
      if (row._id === "pending") summary.pending = row.count || 0;
      if (row._id === "verified") {
        summary.verified = row.count || 0;
        summary.verifiedRevenueBDT = row.totalBDT || 0;
      }
      if (row._id === "rejected") summary.rejected = row.count || 0;
    }

    summary.allPassCount = orders.filter(
      (o) => o.orderType === "all-templates-pass" && o.status === "verified"
    ).length;

    return NextResponse.json({
      success: true,
      orders: JSON.parse(JSON.stringify(orders)),
      summary,
      catalogOptions: JSON.parse(JSON.stringify(catalogOptions)),
    });
  } catch (error) {
    console.error("GET /api/admin/purchases error:", error);
    return NextResponse.json(
      { error: "Failed to load template orders." },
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
    const orderType =
      body.orderType === "all-templates-pass"
        ? "all-templates-pass"
        : "single-template";
    const productSlug =
      typeof body.productSlug === "string" ? body.productSlug.trim() : "";
    const paymentMethod =
      typeof body.paymentMethod === "string" ? body.paymentMethod.trim() : "";
    const currency = body.currency === "USD" ? "USD" : "BDT";
    const amount = Number(body.amount);
    const autoVerify = Boolean(body.autoVerify);

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const paymentNumber =
      typeof body.paymentNumber === "string"
        ? body.paymentNumber.trim()
        : phone;
    const transactionId =
      typeof body.transactionId === "string"
        ? body.transactionId.trim().toUpperCase()
        : `ADMIN-${Date.now().toString(36).toUpperCase()}`;
    const adminNotes =
      typeof body.adminNotes === "string" ? body.adminNotes.trim() : "";

    if (!ALLOWED_METHODS.includes(paymentMethod as TemplatePaymentMethod)) {
      return NextResponse.json(
        { error: "Invalid payment method." },
        { status: 400 }
      );
    }
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !phone) {
      return NextResponse.json(
        { error: "Customer name, valid email, and phone are required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Valid payment amount is required." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let productId: string | undefined;
    let resolvedSlug = "all-templates-access";
    let resolvedTitle = "All-Templates Lifetime Developer Pass";

    if (orderType === "single-template") {
      if (!productSlug) {
        return NextResponse.json(
          { error: "Please select a template." },
          { status: 400 }
        );
      }
      const product = await TemplateProduct.findOne({
        slug: productSlug,
      }).lean<ITemplateProductClient | null>();
      if (!product) {
        return NextResponse.json(
          { error: "Selected template not found." },
          { status: 404 }
        );
      }
      productId = String(product._id);
      resolvedSlug = product.slug;
      resolvedTitle = product.title;
    }

    let linkedUserId: string | undefined;
    if (autoVerify) {
      let customer = await UserModel.findOne({ email });
      if (!customer) {
        const userId = await generateUserId();
        const existingPhone = await UserModel.findOne({ mobile: phone }).select("_id");
        customer = await UserModel.create({
          userId,
          fullname: name,
          email,
          mobile: existingPhone ? undefined : phone,
          role: UserRole.USER,
          accountType:
            orderType === "all-templates-pass"
              ? AccountType.PRO
              : AccountType.VERIFIED,
          hasAllTemplatesAccessPass: orderType === "all-templates-pass",
          templateAccessGrantedAt:
            orderType === "all-templates-pass" ? new Date() : undefined,
          status: "Active",
        });
      } else if (orderType === "all-templates-pass") {
        customer.hasAllTemplatesAccessPass = true;
        customer.templateAccessGrantedAt = new Date();
        if (customer.accountType === AccountType.FREE) {
          customer.accountType = AccountType.PRO;
        }
        await customer.save();
      }
      linkedUserId = String(customer._id);
    }

    const order = await TemplateOrder.create({
      orderId: generateAdminOrderId(),
      userId: linkedUserId,
      orderType,
      productId,
      productSlug: resolvedSlug,
      productTitle: resolvedTitle,
      amount,
      currency,
      paymentMethod: paymentMethod as TemplatePaymentMethod,
      manualPaymentInfo: {
        paymentNumber,
        transactionId,
        accountType: "Personal",
      },
      customerInfo: { name, email, phone },
      status: autoVerify ? "verified" : "pending",
      source: "admin-manual",
      verifiedBy: autoVerify ? session.user.email : undefined,
      verifiedAt: autoVerify ? new Date() : undefined,
      adminNotes,
    });

    await AuditLog.create({
      title: "Manual Template Order Created",
      detail: `${order.orderId} (${resolvedTitle}) created for ${email} (${amount} ${currency}, ${autoVerify ? "Verified" : "Pending"}).`,
      tag: "TEMPLATE_ORDER",
      color: autoVerify ? "green" : "amber",
      actorEmail: session.user.email,
    });

    return NextResponse.json(
      { success: true, order: JSON.parse(JSON.stringify(order)) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/purchases error:", error);
    return NextResponse.json(
      { error: "Failed to create manual template order." },
      { status: 500 }
    );
  }
}
