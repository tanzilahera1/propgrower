import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { TemplateProduct } from "@/models/TemplateProduct";
import {
  TemplateOrder,
  TemplatePaymentMethod,
} from "@/models/TemplateOrder";
import {
  ITemplateProductClient,
  ProductCategory,
  ProductStatus,
} from "@/types/template";
import { sendNotification } from "@/lib/notifications";
import { getDiscountedPrice, getBdPrice } from "@/utils/templatePrice";

const ALLOWED_PAYMENT_METHODS: TemplatePaymentMethod[] = [
  "manual-bkash",
  "manual-nagad",
  "manual-rocket",
];

const ALL_PASS_PRICE_BDT = 16000;
const ALL_PASS_PRICE_USD = 149;

function getClientIp(request: NextRequest): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "IP_Not_Available";
}

function generateTemplateOrderId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const ts = Date.now().toString(36).slice(-2).toUpperCase();
  return `PGL-${yy}${mm}${dd}-${ts}${rand}`;
}

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const isTemplatesPass = Boolean(body.isTemplatesPass);
    const productSlug =
      typeof body.productSlug === "string" ? body.productSlug.trim() : "";
    const paymentMethod =
      typeof body.paymentMethod === "string" ? body.paymentMethod.trim() : "";
    const currency = body.currency === "USD" ? "USD" : "BDT";

    const rawCustomer =
      typeof body.customerInfo === "object" && body.customerInfo !== null
        ? (body.customerInfo as Record<string, unknown>)
        : {};
    const rawManual =
      typeof body.manualPaymentInfo === "object" &&
      body.manualPaymentInfo !== null
        ? (body.manualPaymentInfo as Record<string, unknown>)
        : {};

    const name =
      typeof rawCustomer.name === "string" ? rawCustomer.name.trim() : "";
    const email =
      typeof rawCustomer.email === "string"
        ? rawCustomer.email.trim().toLowerCase()
        : "";
    const phone =
      typeof rawCustomer.phone === "string" ? rawCustomer.phone.trim() : "";
    const paymentNumber =
      typeof rawManual.paymentNumber === "string"
        ? rawManual.paymentNumber.trim()
        : "";
    const transactionId =
      typeof rawManual.transactionId === "string"
        ? rawManual.transactionId.trim().toUpperCase()
        : "";
    const accountType =
      typeof rawManual.accountType === "string" && rawManual.accountType.trim()
        ? rawManual.accountType.trim()
        : "Personal";

    if (
      !ALLOWED_PAYMENT_METHODS.includes(paymentMethod as TemplatePaymentMethod)
    ) {
      return NextResponse.json(
        { error: "Please select bKash, Nagad, or Rocket" },
        { status: 400 }
      );
    }

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name" },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    const normalizedPhone = phone.replace(/[\s()-]/g, "");
    if (!/^(\+?[0-9]{7,15}|01[0-9]{9})$/.test(normalizedPhone)) {
      return NextResponse.json(
        { error: "Please enter a valid WhatsApp / contact phone number" },
        { status: 400 }
      );
    }

    const normalizedPayNumber = paymentNumber.replace(/[\s-]/g, "");
    if (!/^01[0-9]{9}$/.test(normalizedPayNumber)) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid 11-digit Bangladeshi sender number (01XXXXXXXXX)",
        },
        { status: 400 }
      );
    }

    if (transactionId.length < 4) {
      return NextResponse.json(
        { error: "Please enter a valid Transaction ID (TrxID)" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let resolvedProductId: string | undefined;
    let resolvedSlug: string;
    let resolvedTitle: string;
    let authoritativeAmount: number;

    if (isTemplatesPass) {
      resolvedSlug = "all-templates-access";
      resolvedTitle = "All-Templates Lifetime Developer Pass";
      authoritativeAmount =
        currency === "USD" ? ALL_PASS_PRICE_USD : ALL_PASS_PRICE_BDT;
    } else {
      if (!productSlug) {
        return NextResponse.json(
          { error: "Missing template identifier" },
          { status: 400 }
        );
      }

      const product = await TemplateProduct.findOne({
        slug: productSlug,
        status: ProductStatus.PUBLISHED,
        category: ProductCategory.WEBSITE,
      }).lean<ITemplateProductClient | null>();

      if (!product) {
        return NextResponse.json(
          { error: "Template not found or no longer available" },
          { status: 404 }
        );
      }

      if (product.payment?.manual?.enabled === false) {
        return NextResponse.json(
          { error: "Manual mobile banking payment is disabled for this item" },
          { status: 400 }
        );
      }

      const priceUSD = getDiscountedPrice(
        product.regularPriceUSD,
        product.salePriceUSD
      );
      const priceBDT = getBdPrice(priceUSD, product.salePriceBDT);

      resolvedProductId = String(product._id);
      resolvedSlug = product.slug;
      resolvedTitle = product.title;
      authoritativeAmount = currency === "USD" ? priceUSD : priceBDT;
    }

    const orderId = generateTemplateOrderId();

    const createdOrder = await TemplateOrder.create({
      orderId,
      orderType: isTemplatesPass ? "all-templates-pass" : "single-template",
      productId: resolvedProductId,
      productSlug: resolvedSlug,
      productTitle: resolvedTitle,
      amount: authoritativeAmount,
      currency,
      paymentMethod: paymentMethod as TemplatePaymentMethod,
      manualPaymentInfo: {
        paymentNumber: normalizedPayNumber,
        transactionId,
        accountType,
      },
      customerInfo: {
        name,
        email,
        phone: normalizedPhone,
      },
      status: "pending",
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent") || "Unknown",
    });

    if (!isTemplatesPass && resolvedProductId) {
      TemplateProduct.findByIdAndUpdate(resolvedProductId, {
        $inc: { "stats.sales": 1 },
      })
        .exec()
        .catch(() => {});
    }

    try {
      const methodLabel = paymentMethod.replace("manual-", "").toUpperCase();
      await sendNotification({
        title: isTemplatesPass
          ? "New All-Templates Lifetime Pass Order"
          : "New Template Source Code Order",
        source: "Order",
        details: {
          "Order ID": createdOrder.orderId,
          Customer: name,
          Email: email,
          "WhatsApp / Phone": normalizedPhone,
          Item: resolvedTitle,
          Amount: `${authoritativeAmount.toLocaleString()} ${currency}`,
          "Payment Method": `${methodLabel} (Personal)`,
          "Sender Number": normalizedPayNumber,
          "Transaction ID": transactionId,
        },
      });
    } catch (notifyError) {
      console.error("Notification dispatch failed (non-fatal):", notifyError);
    }

    return NextResponse.json(
      {
        success: true,
        orderId: createdOrder.orderId,
        message: "Order submitted successfully!",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Template order submission error:", error);
    return NextResponse.json(
      { error: "Failed to submit order. Please try again." },
      { status: 500 }
    );
  }
}
