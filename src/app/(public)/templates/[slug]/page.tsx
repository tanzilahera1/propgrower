import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import TemplateDetailClient from "./TemplateDetailClient";
import {
  getAllTemplateSlugs,
  getRelatedTemplates,
  getTemplateBySlug,
} from "@/lib/templatesData";

export async function generateStaticParams() {
  const slugs = await getAllTemplateSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getTemplateBySlug(slug);

  if (!product) {
    return { title: "Template Not Found" };
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://propgrower.com";
  const canonicalUrl = `${baseUrl}/templates/${slug}`;

  return {
    title: product.metaTitle ? { absolute: product.metaTitle } : product.title,
    description: product.metaDescription || product.description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: product.metaTitle || `${product.title} | PropGrower`,
      description: product.metaDescription || product.description,
      url: canonicalUrl,
      images: product.thumbnail
        ? [{ url: product.thumbnail, alt: product.title }]
        : [{ url: "/og.png", alt: product.title }],
      type: "website",
    },
  };
}

async function TemplateDetailLoader({ slug }: { slug: string }) {
  const product = await getTemplateBySlug(slug);
  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedTemplates(
    product.subCategory,
    product.slug
  );

  return (
    <TemplateDetailClient
      slug={slug}
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}

export default async function TemplateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-20 pb-8 min-h-screen animate-pulse">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 h-[560px] rounded-2xl bg-gray-200" />
            <div className="lg:col-span-5 h-80 rounded-2xl bg-gray-200" />
          </div>
        </div>
      }
    >
      <TemplateDetailLoader slug={slug} />
    </Suspense>
  );
}
