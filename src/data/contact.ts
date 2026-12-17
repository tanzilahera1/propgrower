export const COMPANY_CONTACT = {
  name: "PropGrower",
  whatsappNumber: "+97431468133",
  whatsappDigits: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "97431468133",
  whatsappDisplay: "+974 3146 8133",
  email: "contact@propgrower.com",
};

export function getCompanyWhatsAppUrl(message?: string): string {
  const digits = COMPANY_CONTACT.whatsappDigits.replace(/[^0-9]/g, "");
  if (!message) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
