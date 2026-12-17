import fs from "fs";
import path from "path";
import crypto from "crypto";
import { execFile } from "child_process";
import { promisify } from "util";
import { connectToDatabase } from "@/lib/mongodb";
import { TemplateProduct } from "@/models/TemplateProduct";
import {
  ITemplateProductClient,
  PreviewType,
  ProductCategory,
  ProductStatus,
  StorageType,
} from "@/types/template";
import { SHOWCASE_BASE_URL } from "@/utils/templateShowcase";

const execFileAsync = promisify(execFile);

export interface ShowcaseTemplateItem {
  id: string;
  title: string;
  category: string;
  description: string;
  image?: string;
  demoUrl?: string;
}

export async function getShowcaseTemplates(): Promise<ShowcaseTemplateItem[]> {
  try {
    const candidatePaths = [
      path.resolve(process.cwd(), "../mest-showcase/src/lib/showcase-data.ts"),
      path.resolve(process.cwd(), "mest-showcase/src/lib/showcase-data.ts"),
      path.resolve(process.cwd(), "../../mest-showcase/src/lib/showcase-data.ts"),
    ];

    for (const candidate of candidatePaths) {
      if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
        const fileContent = fs.readFileSync(/*turbopackIgnore: true*/ candidate, "utf8");
        const match = fileContent.match(
          /export const demos:\s*Demo\[\]\s*=\s*(\[[\s\S]*?\]);/
        );
        if (match?.[1]) {
          const rawDemos = new Function(`return ${match[1]}`)() as ShowcaseTemplateItem[];
          if (Array.isArray(rawDemos) && rawDemos.length > 0) {
            return rawDemos.map((d) => ({
              ...d,
              demoUrl: `${SHOWCASE_BASE_URL}/${d.category}/${d.id}`,
            }));
          }
        }
      }
    }
  } catch (err) {
    console.warn("[templateSync] Local showcase-data read failed:", err);
  }

  try {
    const res = await fetch(`${SHOWCASE_BASE_URL}/api/templates?full=true`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.templates)) {
        return data.templates.map((d: ShowcaseTemplateItem) => ({
          ...d,
          demoUrl: `${SHOWCASE_BASE_URL}/${d.category}/${d.id}`,
        }));
      }
    }
  } catch (err) {
    console.error("[templateSync] Remote showcase fetch failed:", err);
  }

  return [];
}

function getSystemBrowserPath(): string | null {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];

  for (const binPath of candidates) {
    if (fs.existsSync(/*turbopackIgnore: true*/ binPath)) {
      return binPath;
    }
  }
  return null;
}

async function uploadToCloudinarySigned(
  buffer: Buffer,
  slug: string
): Promise<string | null> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "prop-grower/templates";
  const signPayload = `folder=${folder}&overwrite=true&public_id=${slug}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(signPayload).digest("hex");

  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(buffer)], { type: "image/png" }),
    `${slug}.png`
  );
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("public_id", slug);
  form.append("overwrite", "true");
  form.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: form }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cloudinary upload failed: ${errText}`);
  }
  const uploaded = (await res.json()) as { secure_url?: string };
  return uploaded.secure_url || null;
}

export async function captureSnapshot(
  url: string,
  slug: string
): Promise<string> {
  if (process.env.VERCEL) {
    throw new Error(
      "Headless browser capture is only available in local/non-serverless mode unless Cloudinary/remote capture is configured."
    );
  }

  const browserPath = getSystemBrowserPath();
  if (!browserPath) {
    throw new Error("No local Chrome or Edge binary found for Re-Snap capture.");
  }

  const snapsDir = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public", "template-snaps");
  fs.mkdirSync(/*turbopackIgnore: true*/ snapsDir, { recursive: true });

  const fileName = `${slug}.png`;
  const targetPath = path.join(snapsDir, fileName);

  await execFileAsync(
    browserPath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--mute-audio",
      "--window-size=1440,900",
      "--virtual-time-budget=5000",
      `--screenshot=${targetPath}`,
      url,
    ],
    { timeout: 35000 }
  );

  if (!fs.existsSync(/*turbopackIgnore: true*/ targetPath)) {
    throw new Error("Browser finished without writing screenshot file.");
  }

  const buffer = fs.readFileSync(/*turbopackIgnore: true*/ targetPath);
  const cloudinaryUrl = await uploadToCloudinarySigned(buffer, slug);
  if (cloudinaryUrl) {
    return cloudinaryUrl;
  }

  return `/template-snaps/${fileName}?v=${Date.now()}`;
}

export async function getSyncStatus() {
  await connectToDatabase();
  const showcaseList = await getShowcaseTemplates();

  const dbProducts = await TemplateProduct.find({
    category: ProductCategory.WEBSITE,
  })
    .select("slug title thumbnail")
    .lean<Pick<ITemplateProductClient, "slug" | "title" | "thumbnail">[]>();

  const dbMap = new Map(dbProducts.map((p) => [p.slug, p]));

  const missingFromDb: ShowcaseTemplateItem[] = [];
  const needingThumbnail: ShowcaseTemplateItem[] = [];
  const fullySynced: ShowcaseTemplateItem[] = [];

  for (const item of showcaseList) {
    const dbItem = dbMap.get(item.id);
    if (!dbItem) {
      missingFromDb.push(item);
    } else if (
      !dbItem.thumbnail ||
      (!dbItem.thumbnail.includes("cloudinary") &&
        !dbItem.thumbnail.startsWith("/template-snaps/"))
    ) {
      needingThumbnail.push(item);
    } else {
      fullySynced.push(item);
    }
  }

  return {
    totalShowcase: showcaseList.length,
    totalInDb: dbProducts.length,
    missingCount: missingFromDb.length,
    needingThumbnailCount: needingThumbnail.length,
    fullySyncedCount: fullySynced.length,
    missing: missingFromDb,
    needingThumbnail,
  };
}

export async function syncSingleTemplate(
  item: ShowcaseTemplateItem,
  options: { captureThumbnail?: boolean; forceCapture?: boolean } = {}
) {
  await connectToDatabase();

  const existing = await TemplateProduct.findOne({ slug: item.id })
    .select("thumbnail")
    .lean<Pick<ITemplateProductClient, "thumbnail"> | null>();

  const hasCustomThumb =
    existing?.thumbnail &&
    (existing.thumbnail.includes("cloudinary") ||
      existing.thumbnail.startsWith("/template-snaps/"));

  let thumbnailUrl = item.image || "";

  if (hasCustomThumb && !options.forceCapture) {
    thumbnailUrl = existing.thumbnail;
  } else if (options.captureThumbnail) {
    const demoUrl =
      item.demoUrl || `${SHOWCASE_BASE_URL}/${item.category}/${item.id}`;
    thumbnailUrl = await captureSnapshot(demoUrl, item.id);
  }

  const finalThumb =
    thumbnailUrl ||
    existing?.thumbnail ||
    item.image ||
    "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800";

  const result = await TemplateProduct.findOneAndUpdate(
    { slug: item.id },
    {
      $set: {
        title: item.title,
        slug: item.id,
        category: ProductCategory.WEBSITE,
        subCategory: item.category,
        description: item.description,
        thumbnail: finalThumb,
        images: [{ url: finalThumb, alt: item.title, order: 1 }],
        previewConfig: {
          type: PreviewType.WEBSITE_LIVE,
          websiteRoute: "/preview/websites",
          externalUrl: `${SHOWCASE_BASE_URL}/${item.category}/${item.id}`,
        },
        downloadConfig: {
          storageType: StorageType.LOCAL,
          fileFormat: "ZIP (Complete Source Code)",
          fileSize: "1.2 MB",
        },
        features: [
          "Production-Ready Next.js & Tailwind CSS Architecture",
          "Pixel-Perfect Responsive UI/UX Across All Devices",
          "SEO Optimized & Lightning Fast Core Web Vitals",
          "Full Source Code Ready for Vercel Deployment",
        ],
        techStack: ["Next.js", "React", "Tailwind CSS", "TypeScript"],
        status: ProductStatus.PUBLISHED,
      },
      $setOnInsert: {
        regularPriceUSD: 49,
        salePriceUSD: 19,
        salePriceBDT: 2280,
        featured: false,
        trending: false,
        bestseller: false,
        payment: {
          gumroad: { enabled: false },
          manual: { enabled: true },
        },
        includesFiles: ["Complete Source Code", "Setup Guide"],
        version: "1.0.0",
        createdAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  return result;
}
