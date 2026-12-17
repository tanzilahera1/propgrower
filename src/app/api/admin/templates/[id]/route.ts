import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import {
  requireStaffSession,
  revalidateTemplatesCache,
} from "@/lib/adminAuth";
import { TemplateProduct } from "@/models/TemplateProduct";
import AuditLog from "@/models/AuditLog";
import { ProductStatus, StorageType } from "@/types/template";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();

    await connectToDatabase();

    const existing = await TemplateProduct.findById(id);
    if (!existing) {
      return NextResponse.json(
        { error: "Template not found." },
        { status: 404 }
      );
    }

    if (typeof body.title === "string" && body.title.trim()) {
      existing.title = body.title.trim();
    }
    if (typeof body.subtitle === "string") {
      existing.subtitle = body.subtitle.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      existing.description = body.description.trim();
    }
    if (typeof body.subCategory === "string" && body.subCategory.trim()) {
      existing.subCategory = body.subCategory.trim().toLowerCase();
    }
    if (typeof body.thumbnail === "string" && body.thumbnail.trim()) {
      existing.thumbnail = body.thumbnail.trim();
    }
    if (body.regularPriceUSD !== undefined) {
      const reg = Number(body.regularPriceUSD);
      if (Number.isFinite(reg) && reg > 0) existing.regularPriceUSD = reg;
    }
    if (body.salePriceUSD !== undefined) {
      existing.salePriceUSD =
        body.salePriceUSD === "" || body.salePriceUSD === null
          ? undefined
          : Number(body.salePriceUSD);
    }
    if (body.salePriceBDT !== undefined) {
      existing.salePriceBDT =
        body.salePriceBDT === "" || body.salePriceBDT === null
          ? undefined
          : Number(body.salePriceBDT);
    }
    if (typeof body.featured === "boolean") existing.featured = body.featured;
    if (typeof body.trending === "boolean") existing.trending = body.trending;
    if (typeof body.bestseller === "boolean") existing.bestseller = body.bestseller;
    if (typeof body.version === "string" && body.version.trim()) {
      existing.version = body.version.trim();
    }
    if (
      typeof body.status === "string" &&
      Object.values(ProductStatus).includes(body.status as ProductStatus)
    ) {
      existing.status = body.status as ProductStatus;
    }

    if (typeof body.websiteRoute === "string") {
      existing.previewConfig = {
        ...existing.previewConfig,
        websiteRoute: body.websiteRoute.trim(),
      };
    }

    if (
      typeof body.downloadUrl === "string" ||
      typeof body.storageType === "string" ||
      typeof body.fileFormat === "string"
    ) {
      existing.downloadConfig = {
        ...existing.downloadConfig,
        storageType:
          typeof body.storageType === "string" &&
          Object.values(StorageType).includes(body.storageType as StorageType)
            ? (body.storageType as StorageType)
            : existing.downloadConfig?.storageType || StorageType.GOOGLE_DRIVE,
        externalUrl:
          typeof body.downloadUrl === "string"
            ? body.downloadUrl.trim()
            : existing.downloadConfig?.externalUrl,
        fileFormat:
          typeof body.fileFormat === "string"
            ? body.fileFormat.trim()
            : existing.downloadConfig?.fileFormat,
      };
    }

    if (
      typeof body.manualEnabled === "boolean" ||
      typeof body.bkashNumber === "string" ||
      typeof body.nagadNumber === "string" ||
      typeof body.gumroadEnabled === "boolean" ||
      typeof body.gumroadUrl === "string"
    ) {
      existing.payment = {
        gumroad: {
          enabled:
            typeof body.gumroadEnabled === "boolean"
              ? body.gumroadEnabled
              : Boolean(existing.payment?.gumroad?.enabled),
          productUrl:
            typeof body.gumroadUrl === "string"
              ? body.gumroadUrl.trim()
              : existing.payment?.gumroad?.productUrl,
          productId: existing.payment?.gumroad?.productId,
        },
        manual: {
          enabled:
            typeof body.manualEnabled === "boolean"
              ? body.manualEnabled
              : existing.payment?.manual?.enabled ?? true,
          instructions: existing.payment?.manual?.instructions,
          bkashNumber:
            typeof body.bkashNumber === "string"
              ? body.bkashNumber.trim()
              : existing.payment?.manual?.bkashNumber,
          nagadNumber:
            typeof body.nagadNumber === "string"
              ? body.nagadNumber.trim()
              : existing.payment?.manual?.nagadNumber,
        },
      };
    }

    existing.lastUpdated = new Date();
    await existing.save();

    revalidateTemplatesCache(existing.slug);

    await AuditLog.create({
      title: "Template Updated",
      detail: `Updated template "${existing.title}" (${existing.slug}).`,
      tag: "TEMPLATE_UPDATE",
      color: "amber",
      actorEmail: session.user.email,
    });

    return NextResponse.json({
      success: true,
      template: JSON.parse(JSON.stringify(existing)),
    });
  } catch (error) {
    console.error("PATCH /api/admin/templates/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update template." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  const { session, unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse || !session) return unauthorizedResponse;

  try {
    const { id } = await context.params;
    await connectToDatabase();

    const deleted = await TemplateProduct.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Template not found." },
        { status: 404 }
      );
    }

    revalidateTemplatesCache(deleted.slug);

    await AuditLog.create({
      title: "Template Deleted",
      detail: `Deleted template "${deleted.title}" (${deleted.slug}).`,
      tag: "TEMPLATE_DELETE",
      color: "red",
      actorEmail: session.user.email,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/admin/templates/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete template." },
      { status: 500 }
    );
  }
}
