import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import {
  requireStaffSession,
  revalidateTemplatesCache,
} from "@/lib/adminAuth";
import { TemplateProduct } from "@/models/TemplateProduct";
import AuditLog from "@/models/AuditLog";
import {
  ITemplateProductClient,
  PreviewType,
  ProductCategory,
  ProductStatus,
  StorageType,
} from "@/types/template";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(request: NextRequest) {
  await connection();
  const { unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const subCategory = searchParams.get("subCategory");
    const search = searchParams.get("search")?.trim();

    const filter: Record<string, unknown> = {
      category: ProductCategory.WEBSITE,
    };

    if (status && Object.values(ProductStatus).includes(status as ProductStatus)) {
      filter.status = status;
    }
    if (subCategory && subCategory !== "all") {
      filter.subCategory = subCategory;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { slug: { $regex: search, $options: "i" } },
        { subCategory: { $regex: search, $options: "i" } },
      ];
    }

    const templates = await TemplateProduct.find(filter)
      .sort({ featured: -1, createdAt: -1 })
      .lean<ITemplateProductClient[]>();

    const publishedCount = templates.filter(
      (t) => t.status === ProductStatus.PUBLISHED
    ).length;
    const featuredCount = templates.filter((t) => t.featured).length;
    const totalSales = templates.reduce(
      (sum, t) => sum + (t.stats?.sales || 0),
      0
    );

    return NextResponse.json({
      success: true,
      templates: JSON.parse(JSON.stringify(templates)),
      summary: {
        total: templates.length,
        published: publishedCount,
        featured: featuredCount,
        totalSales,
      },
    });
  } catch (error) {
    console.error("GET /api/admin/templates error:", error);
    return NextResponse.json(
      { error: "Failed to load template catalog." },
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
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const rawSlug =
      typeof body.slug === "string" && body.slug.trim()
        ? body.slug
        : title;
    const slug = slugify(rawSlug);
    const description =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim()
        : `${title} production Next.js template.`;
    const thumbnail =
      typeof body.thumbnail === "string" ? body.thumbnail.trim() : "";
    const regularPriceUSD = Number(body.regularPriceUSD);
    const salePriceUSD =
      body.salePriceUSD !== undefined && body.salePriceUSD !== ""
        ? Number(body.salePriceUSD)
        : undefined;
    const salePriceBDT =
      body.salePriceBDT !== undefined && body.salePriceBDT !== ""
        ? Number(body.salePriceBDT)
        : undefined;

    if (!title || !slug || !thumbnail) {
      return NextResponse.json(
        { error: "Title, valid slug, and thumbnail URL are required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(regularPriceUSD) || regularPriceUSD <= 0) {
      return NextResponse.json(
        { error: "Regular USD price must be greater than 0." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const exists = await TemplateProduct.findOne({ slug }).select("_id");
    if (exists) {
      return NextResponse.json(
        { error: `Slug "${slug}" already exists.` },
        { status: 409 }
      );
    }

    const created = await TemplateProduct.create({
      slug,
      title,
      subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() : undefined,
      description,
      category: ProductCategory.WEBSITE,
      subCategory:
        typeof body.subCategory === "string" && body.subCategory.trim()
          ? body.subCategory.trim().toLowerCase()
          : "business",
      regularPriceUSD,
      salePriceUSD,
      salePriceBDT,
      thumbnail,
      images: [{ url: thumbnail, alt: title, order: 0 }],
      previewConfig: {
        type: PreviewType.WEBSITE_LIVE,
        websiteRoute:
          typeof body.websiteRoute === "string" ? body.websiteRoute.trim() : "",
        externalUrl:
          typeof body.externalPreviewUrl === "string"
            ? body.externalPreviewUrl.trim()
            : "",
      },
      downloadConfig: {
        storageType:
          typeof body.storageType === "string" &&
          Object.values(StorageType).includes(body.storageType as StorageType)
            ? (body.storageType as StorageType)
            : StorageType.GOOGLE_DRIVE,
        externalUrl:
          typeof body.downloadUrl === "string" ? body.downloadUrl.trim() : "",
        fileFormat:
          typeof body.fileFormat === "string" && body.fileFormat.trim()
            ? body.fileFormat.trim()
            : "ZIP / Next.js Source",
        fileSize:
          typeof body.fileSize === "string" ? body.fileSize.trim() : "Clean Repo",
      },
      payment: {
        gumroad: {
          enabled: Boolean(body.gumroadEnabled && body.gumroadUrl),
          productUrl:
            typeof body.gumroadUrl === "string" ? body.gumroadUrl.trim() : "",
        },
        manual: {
          enabled: body.manualEnabled !== false,
          bkashNumber:
            typeof body.bkashNumber === "string"
              ? body.bkashNumber.trim()
              : undefined,
          nagadNumber:
            typeof body.nagadNumber === "string"
              ? body.nagadNumber.trim()
              : undefined,
        },
      },
      features: Array.isArray(body.features) ? body.features : [],
      techStack: Array.isArray(body.techStack)
        ? body.techStack
        : ["Next.js", "TypeScript", "Tailwind CSS"],
      perfectFor: Array.isArray(body.perfectFor) ? body.perfectFor : [],
      includesFiles: ["Complete Source Code", "Setup Guide"],
      version: typeof body.version === "string" && body.version.trim() ? body.version.trim() : "1.0.0",
      tags: Array.isArray(body.tags) ? body.tags : [],
      featured: Boolean(body.featured),
      trending: Boolean(body.trending),
      bestseller: Boolean(body.bestseller),
      status:
        body.status &&
        Object.values(ProductStatus).includes(body.status as ProductStatus)
          ? (body.status as ProductStatus)
          : ProductStatus.PUBLISHED,
    });

    revalidateTemplatesCache(created.slug);

    await AuditLog.create({
      title: "Template Created",
      detail: `Created template "${created.title}" (/${created.slug}).`,
      tag: "TEMPLATE_CREATE",
      color: "green",
      actorEmail: session.user.email,
    });

    return NextResponse.json(
      { success: true, template: JSON.parse(JSON.stringify(created)) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/admin/templates error:", error);
    return NextResponse.json(
      { error: "Failed to create template." },
      { status: 500 }
    );
  }
}
