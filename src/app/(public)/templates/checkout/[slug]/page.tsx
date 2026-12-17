import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CheckoutClient from "./CheckoutClient";
import CheckoutLoading from "./loading";
import { getAllTemplateSlugs, getTemplateBySlug } from "@/lib/templatesData";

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
    return {
      title: "Checkout | PropGrower",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Checkout: ${product.title} | PropGrower`,
    description: `Complete your purchase of ${product.title} via bKash, Nagad, Rocket, or WhatsApp.`,
    robots: { index: false, follow: false },
  };
}

async function CheckoutLoader({ slug }: { slug: string }) {
  const product = await getTemplateBySlug(slug);

  if (!product || product.payment?.manual?.enabled === false) {
    notFound();
  }

  return <CheckoutClient product={product} />;
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutLoader slug={slug} />
    </Suspense>
  );
}
