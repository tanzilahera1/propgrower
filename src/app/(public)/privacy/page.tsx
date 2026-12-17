import type { Metadata } from "next";
import PrivacyClient from "./PrivacyClient";

export const metadata: Metadata = {
  title: "Privacy Policy & Client Data Protection | PropGrower",
  description:
    "Review PropGrower's Zero-Data-Resale privacy policy. We strictly safeguard luxury stay direct bookings, broker data, and inquiry records under GDPR and CCPA compliance.",
  keywords: [
    "PropGrower privacy policy",
    "real estate client data protection",
    "GDPR luxury property booking privacy",
    "zero data resale real estate policy",
  ],
  alternates: {
    canonical: "https://propgrower.com/privacy",
  },
  openGraph: {
    title: "Privacy Policy & Client Data Protection | PropGrower",
    description:
      "Review PropGrower's Zero-Data-Resale privacy policy. GDPR and CCPA compliant client protection.",
    url: "https://propgrower.com/privacy",
    siteName: "PropGrower",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "PropGrower Privacy Policy",
      },
    ],
    locale: "en_US",
    type: "website",
  },
};

export default function PrivacyPage() {
  return <PrivacyClient />;
}

