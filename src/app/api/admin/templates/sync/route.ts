import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import {
  requireStaffSession,
  revalidateTemplatesCache,
} from "@/lib/adminAuth";
import {
  getShowcaseTemplates,
  getSyncStatus,
  syncSingleTemplate,
} from "@/lib/templateSync";
import { TemplateProduct } from "@/models/TemplateProduct";
import { connectToDatabase } from "@/lib/mongodb";
import { ITemplateProductClient } from "@/types/template";

export async function GET() {
  await connection();
  const { unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const status = await getSyncStatus();
    return NextResponse.json({ success: true, status });
  } catch (error) {
    console.error("GET /api/admin/templates/sync error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to inspect sync status.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();
  const { unauthorizedResponse } = await requireStaffSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const body = await request.json().catch(() => ({}));
    const limit = Number(body.limit) > 0 ? Number(body.limit) : 5;
    const captureThumbnail = body.captureThumbnail !== false;
    const forceCapture = Boolean(body.forceCapture);
    const specificId =
      typeof body.specificId === "string" ? body.specificId.trim() : "";

    const showcaseTemplates = await getShowcaseTemplates();

    let targets = showcaseTemplates;

    if (specificId) {
      targets = showcaseTemplates.filter((t) => t.id === specificId);

      // Fallback: if template was created directly in DB and not in showcase-data, allow Re-Snap using DB fields
      if (targets.length === 0) {
        await connectToDatabase();
        const dbDoc = await TemplateProduct.findOne({ slug: specificId })
          .lean<ITemplateProductClient | null>();
        if (!dbDoc) {
          return NextResponse.json(
            { success: false, error: `Template "${specificId}" not found.` },
            { status: 404 }
          );
        }
        targets = [
          {
            id: dbDoc.slug,
            title: dbDoc.title,
            category: dbDoc.subCategory || "ecommerce",
            description: dbDoc.description,
            image: dbDoc.thumbnail,
            demoUrl: dbDoc.previewConfig?.externalUrl || undefined,
          },
        ];
      }
    } else {
      if (showcaseTemplates.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "No showcase templates found to sync.",
          },
          { status: 404 }
        );
      }

      const status = await getSyncStatus();
      const needsWork = [
        ...status.missing,
        ...(forceCapture ? [] : status.needingThumbnail),
      ];

      if (needsWork.length > 0) {
        targets = needsWork.slice(0, limit);
      } else if (forceCapture) {
        targets = showcaseTemplates.slice(0, limit);
      } else {
        return NextResponse.json({
          success: true,
          processed: 0,
          message: "All showcase templates are already synced!",
          status,
          results: [],
        });
      }
    }

    const results: Array<{
      id: string;
      title: string;
      status: "success" | "error";
      thumbnail?: string;
      error?: string;
    }> = [];

    for (const item of targets) {
      try {
        const updated = await syncSingleTemplate(item, {
          captureThumbnail,
          forceCapture,
        });
        results.push({
          id: item.id,
          title: item.title,
          status: "success",
          thumbnail: updated?.thumbnail,
        });
        revalidateTemplatesCache(item.id);
      } catch (err) {
        results.push({
          id: item.id,
          title: item.title,
          status: "error",
          error: err instanceof Error ? err.message : "Snapshot failed",
        });
      }
    }

    if (specificId && results[0]?.status === "error") {
      return NextResponse.json(
        { success: false, error: results[0].error, results },
        { status: 500 }
      );
    }

    const updatedStatus = await getSyncStatus();

    return NextResponse.json({
      success: true,
      processed: results.filter((r) => r.status === "success").length,
      results,
      status: updatedStatus,
    });
  } catch (error) {
    console.error("POST /api/admin/templates/sync error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Showcase sync failed.",
      },
      { status: 500 }
    );
  }
}
