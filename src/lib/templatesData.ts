import { cacheLife, cacheTag } from "next/cache";
import { connectToDatabase } from "@/lib/mongodb";
import { TemplateProduct } from "@/models/TemplateProduct";
import { ITemplateProductClient } from "@/types/template";

export async function getPublishedTemplates(): Promise<ITemplateProductClient[]> {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");

  await connectToDatabase();
  const docs = await TemplateProduct.find({
    category: "website" as ITemplateProductClient["category"],
    status: "published" as ITemplateProductClient["status"],
  })
    .sort({ featured: -1, createdAt: -1 })
    .lean<ITemplateProductClient[]>();

  return JSON.parse(JSON.stringify(docs));
}

export async function getTemplateBySlug(
  slug: string
): Promise<ITemplateProductClient | null> {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");

  await connectToDatabase();
  const doc = await TemplateProduct.findOne({
    slug,
    category: "website" as ITemplateProductClient["category"],
    status: "published" as ITemplateProductClient["status"],
  }).lean<ITemplateProductClient | null>();

  if (!doc) return null;
  return JSON.parse(JSON.stringify(doc));
}

export async function getRelatedTemplates(
  subCategory: string | undefined,
  excludeSlug: string
): Promise<ITemplateProductClient[]> {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");

  await connectToDatabase();
  const baseFilter = {
    category: "website" as ITemplateProductClient["category"],
    status: "published" as ITemplateProductClient["status"],
    slug: { $ne: excludeSlug },
  };

  let docs = await TemplateProduct.find(
    subCategory ? { ...baseFilter, subCategory } : baseFilter
  )
    .sort({ featured: -1, createdAt: -1 })
    .limit(3)
    .lean<ITemplateProductClient[]>();

  if (docs.length < 3 && subCategory) {
    docs = await TemplateProduct.find(baseFilter)
      .sort({ featured: -1, createdAt: -1 })
      .limit(3)
      .lean<ITemplateProductClient[]>();
  }

  return JSON.parse(JSON.stringify(docs));
}

export async function getAllTemplateSlugs(): Promise<string[]> {
  "use cache";
  cacheTag("templates");
  cacheLife("hours");

  await connectToDatabase();
  const docs = await TemplateProduct.find({
    category: "website" as ITemplateProductClient["category"],
    status: "published" as ITemplateProductClient["status"],
  })
    .select("slug -_id")
    .lean<{ slug: string }[]>();

  return docs.map((d) => String(d.slug)).filter(Boolean);
}
