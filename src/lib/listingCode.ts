import Counter from "@/models/Counter";
import type { RoomCity } from "@/models/RoomListing";

const KNOWN_AREA_CODES: Record<string, string> = {
  mansoura: "MNS",
  "al mansoura": "MNS",
  najma: "NJM",
  "old airport": "OAP",
  matar: "MTR",
  "matar qadeem": "MTR",
  "al sadd": "SAD",
  sadd: "SAD",
  "bin mahmoud": "BNM",
  "west bay": "WBY",
  dafna: "DFN",
  lusail: "LSL",
  "the pearl": "PRL",
  pearl: "PRL",
  "madinat khalifa": "MKH",
  duhail: "DHL",
  "al nasr": "NSR",
  nasr: "NSR",
  wakrah: "WKR",
  "al wakrah": "WKR",
  "abu hamour": "ABH",
  "al khor": "KHR",
  marina: "MAR",
  "dubai marina": "MAR",
  downtown: "DWT",
  jlt: "JLT",
  "business bay": "BSB",
  funchal: "FNC",
  madeira: "MAD",
};

function resolveAreaCode(neighborhood?: string): string {
  const raw = String(neighborhood || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!raw) return "GEN";

  for (const [key, code] of Object.entries(KNOWN_AREA_CODES)) {
    if (raw.includes(key)) return code;
  }

  const words = raw
    .split(" ")
    .filter((w) => w && !["al", "the", "old", "new", "near", "street"].includes(w));

  const target = (words[0] || raw.replace(/\s+/g, "")).toUpperCase();
  return (target.slice(0, 3) || "GEN").padEnd(3, "X");
}

/**
 * Generates human-readable atomic room codes like DOH-MNS-001, DOH-NJM-002.
 */
export async function generateSmartListingCode(
  city: RoomCity,
  neighborhood?: string
): Promise<string> {
  const hubPrefix =
    city === "doha" ? "DOH" : city === "madeira" ? "MAD" : "DXB";
  const areaCode = resolveAreaCode(neighborhood);

  try {
    const counterDoc = await Counter.findByIdAndUpdate(
      `room_listing_${hubPrefix}`,
      { $inc: { seq: 1 } },
      { upsert: true, new: true }
    );
    const seq = counterDoc?.seq || 1;
    const seqStr = String(seq).padStart(3, "0");
    return `${hubPrefix}-${areaCode}-${seqStr}`;
  } catch (err) {
    console.warn("[generateSmartListingCode] Counter fallback:", err);
    const fallback = Date.now().toString().slice(-4);
    return `${hubPrefix}-${areaCode}-${fallback}`;
  }
}
