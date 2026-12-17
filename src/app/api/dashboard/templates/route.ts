import { NextResponse } from "next/server";
import { connection } from "next/server";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import UserModel from "@/models/User";
import { TemplateOrder } from "@/models/TemplateOrder";
import { TemplateProduct } from "@/models/TemplateProduct";
import {
  ITemplateProductClient,
  ProductCategory,
  ProductStatus,
} from "@/types/template";
import { getTemplateLiveDemoUrl } from "@/utils/templateShowcase";

export async function GET() {
  await connection();

  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const email = session.user.email.toLowerCase().trim();
    const dbUser = await UserModel.findOne({ email })
      .select("_id email hasAllTemplatesAccessPass templateAccessGrantedAt")
      .lean();

    if (!dbUser) {
      return NextResponse.json({
        success: true,
        hasAllTemplatesAccessPass: false,
        orders: [],
        allAccessTemplates: [],
      });
    }

    const orders = await TemplateOrder.find({
      $or: [
        { userId: String(dbUser._id) },
        { "customerInfo.email": email },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();

    const hasPass =
      Boolean(dbUser.hasAllTemplatesAccessPass) ||
      orders.some(
        (o) => o.orderType === "all-templates-pass" && o.status === "verified"
      );

    const publishedTemplates = await TemplateProduct.find({
      category: ProductCategory.WEBSITE,
      status: ProductStatus.PUBLISHED,
    })
      .select(
        "slug title subCategory thumbnail version previewConfig downloadConfig featured"
      )
      .sort({ featured: -1, createdAt: -1 })
      .lean<ITemplateProductClient[]>();

    const bySlug = new Map<string, ITemplateProductClient>();
    for (const item of publishedTemplates) {
      bySlug.set(item.slug, item);
    }

    const enrichedOrders = orders.map((order) => {
      const product = order.productSlug
        ? bySlug.get(order.productSlug)
        : undefined;
      return {
        _id: String(order._id),
        orderId: order.orderId,
        orderType: order.orderType,
        productSlug: order.productSlug,
        productTitle: order.productTitle,
        amount: order.amount,
        currency: order.currency,
        paymentMethod: order.paymentMethod,
        transactionId: order.manualPaymentInfo?.transactionId,
        status: order.status,
        rejectionReason: order.rejectionReason,
        createdAt: order.createdAt,
        verifiedAt: order.verifiedAt,
        thumbnail: product?.thumbnail || null,
        version: product?.version || "1.0.0",
        subCategory: product?.subCategory || "website",
        liveDemoUrl: product ? getTemplateLiveDemoUrl(product) : null,
        downloadUrl:
          order.status === "verified"
            ? product?.downloadConfig?.externalUrl || null
            : null,
        fileFormat: product?.downloadConfig?.fileFormat || "ZIP / Next.js Source",
      };
    });

    const allAccessTemplates = hasPass
      ? publishedTemplates.map((t) => ({
          _id: String(t._id),
          slug: t.slug,
          title: t.title,
          subCategory: t.subCategory || "website",
          thumbnail: t.thumbnail,
          version: t.version || "1.0.0",
          liveDemoUrl: getTemplateLiveDemoUrl(t),
          downloadUrl: t.downloadConfig?.externalUrl || null,
          fileFormat: t.downloadConfig?.fileFormat || "ZIP / Next.js Source",
        }))
      : [];

    return NextResponse.json({
      success: true,
      hasAllTemplatesAccessPass: hasPass,
      templateAccessGrantedAt: dbUser.templateAccessGrantedAt || null,
      orders: JSON.parse(JSON.stringify(enrichedOrders)),
      allAccessTemplates: JSON.parse(JSON.stringify(allAccessTemplates)),
    });
  } catch (error) {
    console.error("GET /api/dashboard/templates error:", error);
    return NextResponse.json(
      { error: "Failed to load your template downloads." },
      { status: 500 }
    );
  }
}
