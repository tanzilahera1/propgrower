// Permanent immutable project IDs synchronized with templates.mestschool.com (mest-showcase)
export const TEMPLATE_SLUGS_ORDERED: string[] = [
  "aero-wing",
  "aura-estate",
  "solaris-dome",
  "terra-overland",
  "hydron-marine",
  "chronos-vault",
  "nordic-sauna",
  "vapor-drone",
  "kinetic-sim",
  "glacier-cryo",
  "verdant-biosphere",
  "hagane-cutlery",
  "criminal-defense",
  "lex-patent",
  "strada-espresso",
  "umbra-technical",
  "synthetik-lab",
  "aero-glide",
  "zenith-astro",
  "lumina-fine",
  "solis-recovery",
  "strata-craft",
  "velos-atelier",
  "sen-tea",
  "mono-audio",
  "tactile-studio",
  "botanica-lab",
  "lumen-optique",
  "elixir-parfums",
  "kissa-roastery",
  "kanso-living",
  "zari-atelier",
  "aura-horology",
  "rescue-fleet",
  "nourish-child",
  "solar-hope",
  "synapse-neuro",
  "aura-longevity",
  "nomad-luxe",
  "aria-interiors",
  "product-designer",
  "cinematographer",
  "architect",
  "developer",
  "hospital-ship",
  "sky-mansions",
  "luxury-interior",
  "corporate-law",
  "smart-township",
  "clean-water",
  "eye-hospital",
  "dental-care",
  "nursing-institute",
  "music-academy",
  "culinary-arts",
  "stem-robotics",
  "international-school",
  "ielts-prep",
  "online-academy",
  "arjo-agro",
  "commercial-property",
  "apartment-finder",
  "luxury-villas",
  "dream-home",
  "dhaka-marine-dockyard",
  "pizza-lab",
  "dessert-lab",
  "electrician",
  "fitzone-gym",
  "solar-energy",
  "cleaning-agency",
  "car-detailing",
  "landscaping",
  "pest-control",
  "locksmith",
  "plumber",
  "graphic-designer",
  "roofing-painting",
  "fresh-harvest",
  "salonlux",
  "immigration-lawyer",
  "notary-services",
  "law-firm",
  "tele-clinic",
  "hope-givers",
  "bella-cucina",
  "coffee-cafe",
  "sushi-bar",
  "food-truck",
  "cool-comfort-hvac",
  "auto-repair",
  "paws-spa-grooming",
  "forever-yours-planning",
  "biryani-house",
  "kindergarten",
  "mini-wallet",
  "cake-lab",
  "street-food",
  "freshcut",
  "fishcut",
  "local-bakery",
  "businessman-shah-jamal",
  "nord-atelier",
  "sonicwave-pro",
  "ghol",
  "resort-booking",
  "property-brokerage",
  "villa-atlantico",
  "miradouro-do-mar",
  "atlantico-charters",
  "laurissilva-retreat",
  "quinta-da-vinha",
  "lava-springs",
];

export const TEMPLATE_STATIC_IDS: Record<string, number> = {};
TEMPLATE_SLUGS_ORDERED.forEach((slug, index) => {
  TEMPLATE_STATIC_IDS[slug] = index + 1;
});

export const TEMPLATE_ID_MAP: Record<string, string> = {};
Object.entries(TEMPLATE_STATIC_IDS).forEach(([slug, idNum]) => {
  TEMPLATE_ID_MAP[slug] = `ID: ${idNum}`;
});

export function getTemplateId(slug?: string): string {
  if (!slug) return "";
  return TEMPLATE_ID_MAP[slug] || "";
}

export function getTemplateNumericId(slug?: string): number {
  if (!slug) return 0;
  return TEMPLATE_STATIC_IDS[slug] || 0;
}

export function extractTargetIdNumber(rawQuery: string): number | null {
  if (!rawQuery) return null;

  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  let normalized = rawQuery.trim().toLowerCase();
  bengaliDigits.forEach((bDigit, idx) => {
    normalized = normalized.replaceAll(bDigit, idx.toString());
  });

  const idRegex = /^(?:(?:id|project|prj)[\s:\-_#.]*|#)\s*(\d+)$/i;
  const match = normalized.match(idRegex);
  if (match) {
    return parseInt(match[1], 10);
  }

  if (/^\d+$/.test(normalized)) {
    return parseInt(normalized, 10);
  }

  return null;
}
