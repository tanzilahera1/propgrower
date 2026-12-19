/**
 * Notion Headless CRM & Sync Engine
 * Synchronizes incoming tickets from web forms directly into Notion Database
 * and allows /admin and /dashboard to query Notion in real-time.
 */

export const NOTION_RENTAL_DATABASE_ID =
  process.env.NOTION_RENTAL_DATABASE_ID || "41b4bcfc-2b91-81da-8e68-eacd4ba39e8e";

interface CreateNotionLeadParams {
  ticketId: string;
  fullName: string;
  whatsapp?: string;
  territory: string;
  category?: "Tenant Ticket" | "Owner Listing" | "Mover Partner" | "Agency Audit" | "Coordinator Partner";
  microZone?: string;
  hub?: "Doha Qatar" | "Madeira Portugal" | "Dubai UAE";
  propertyType?: string;
  budget?: string | number;
  videoUrl?: string;
  notes?: string;
  source?: string;
}

const NOTION_MICRO_ZONES = [
  "Mansoura",
  "Al Sadd",
  "Al Nasr",
  "Madinat Khalifa",
  "Bin Mahmoud",
  "Dafna West Bay",
  "Najma",
  "Old Airport",
  "Old Al Ghanim",
  "Duhail",
  "Abu Hamour",
  "Izghawa",
  "Madinat Khalifa North",
  "Madinat Khalifa South",
  "Al Markhiya",
  "Al Gharrafa",
  "Other",
];

function mapMicroZone(raw?: string): string {
  if (!raw) return "Other";
  const lower = raw.toLowerCase();
  const match = NOTION_MICRO_ZONES.find(
    (z) => lower.includes(z.toLowerCase()) || z.toLowerCase().includes(lower)
  );
  return match || "Other";
}

function mapRoomTypeForNotion(raw?: string): string {
  const lower = (raw || "").toLowerCase();
  if (lower.includes("1bhk")) return "1BHK";
  if (lower.includes("2bhk")) return "2BHK";
  if (lower.includes("studio")) return "Studio";
  if (lower.includes("master")) return "Master Bedroom";
  if (lower.includes("bedspace")) return "Executive Bedspace";
  if (lower.includes("partition")) return "Partition";
  return "Single Room";
}

/**
 * Creates a record in Notion CRM and returns the created Notion Page ID (or null).
 */
export async function createNotionRecord(
  params: CreateNotionLeadParams
): Promise<string | null> {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) {
    return null;
  }

  try {
    const cleanPhone = (params.whatsapp || "").replace(/[^0-9]/g, "");
    const waLink = cleanPhone ? `https://wa.me/${cleanPhone}` : "";

    let numericBudget = 0;
    if (typeof params.budget === "number") {
      numericBudget = params.budget;
    } else if (typeof params.budget === "string") {
      const match = params.budget.replace(/,/g, "").match(/\d+/);
      if (match) {
        numericBudget = parseInt(match[0], 10);
      }
    }

    let targetHub = params.hub || "Doha Qatar";
    const territoryLower = (params.territory || "").toLowerCase();
    if (territoryLower.includes("madeira") || territoryLower.includes("portugal")) {
      targetHub = "Madeira Portugal";
    } else if (territoryLower.includes("dubai") || territoryLower.includes("uae")) {
      targetHub = "Dubai UAE";
    }

    const properties: Record<string, unknown> = {
      "Listing / Ticket ID": {
        rich_text: [{ text: { content: params.ticketId } }],
      },
      "Ticket / Title": {
        title: [{ text: { content: params.fullName.slice(0, 120) } }],
      },
      Category: {
        select: { name: params.category || "Tenant Ticket" },
      },
      "Contact Name": {
        rich_text: [{ text: { content: params.fullName.slice(0, 120) } }],
      },
      "Target Hub": {
        select: { name: targetHub },
      },
      "Micro-Zone": {
        select: { name: mapMicroZone(params.microZone) },
      },
      "Room Type": {
        select: { name: mapRoomTypeForNotion(params.propertyType) },
      },
      "Monthly Rent QAR": {
        number: numericBudget,
      },
      Status: {
        status: { name: "New Lead" },
      },
      Source: {
        select: { name: params.source || "Website Form" },
      },
      Notes: {
        rich_text: [
          {
            text: {
              content: (params.notes || `Inbound record for ${params.territory}`).slice(
                0,
                1900
              ),
            },
          },
        ],
      },
    };

    if (cleanPhone && params.whatsapp) {
      properties.WhatsApp = { phone_number: params.whatsapp };
      properties["WhatsApp Link"] = { url: waLink };
    }
    if (params.videoUrl && /^https?:\/\//i.test(params.videoUrl.trim())) {
      properties["Video Walkthrough URL"] = { url: params.videoUrl.trim() };
    }

    const res = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        parent: { database_id: NOTION_RENTAL_DATABASE_ID },
        properties,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.warn("[NotionSync] Failed to create page in Notion:", errBody);
      return null;
    }

    const created = (await res.json()) as { id?: string };
    return created.id || null;
  } catch (err) {
    console.error("[NotionSync] Error syncing record to Notion:", err);
    return null;
  }
}

export async function createNotionLead(params: CreateNotionLeadParams): Promise<boolean> {
  const pageId = await createNotionRecord(params);
  return Boolean(pageId);
}

export async function updateNotionRecord(
  notionPageId: string,
  updates: {
    status?: "New Lead" | "Qualified" | "3-Way Bridge Active" | "Viewing Scheduled" | "Deal Closed" | "Lost";
    commissionQar?: number;
    notes?: string;
  }
): Promise<boolean> {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey || !notionPageId) return false;

  try {
    const properties: Record<string, unknown> = {};
    if (updates.status) {
      properties.Status = { status: { name: updates.status } };
    }
    if (typeof updates.commissionQar === "number") {
      properties["Commission QAR"] = { number: updates.commissionQar };
    }
    if (updates.notes !== undefined) {
      properties.Notes = {
        rich_text: [{ text: { content: updates.notes.slice(0, 1900) } }],
      };
    }

    if (Object.keys(properties).length === 0) return true;

    const res = await fetch(`https://api.notion.com/v1/pages/${notionPageId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ properties }),
    });

    if (!res.ok) {
      console.warn("[NotionSync] Failed to update Notion page:", await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error("[NotionSync] Error updating Notion record:", err);
    return false;
  }
}

/**
 * Fetches leads directly from Notion to serve /admin and /dashboard
 */
export async function getNotionLeads() {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://api.notion.com/v1/databases/${NOTION_RENTAL_DATABASE_ID}/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Notion-Version": "2022-06-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          page_size: 100,
          sorts: [{ timestamp: "created_time", direction: "descending" }],
        }),
        next: { revalidate: 10 }, // Cache for 10 seconds (Turbopack ISR)
      }
    );

    if (!res.ok) return null;

    interface NotionRichText {
      plain_text?: string;
    }
    interface NotionPageRecord {
      id: string;
      created_time?: string;
      properties: {
        "Ticket / Title"?: { title?: NotionRichText[] };
        ID?: { unique_id?: { prefix?: string; number?: number } };
        "Listing / Ticket ID"?: { rich_text?: NotionRichText[] };
        "Contact Name"?: { rich_text?: NotionRichText[] };
        WhatsApp?: { phone_number?: string };
        "WhatsApp Link"?: { url?: string };
        Category?: { select?: { name?: string } };
        "Micro-Zone"?: { select?: { name?: string } };
        "Target Hub"?: { select?: { name?: string } };
        "Room Type"?: { select?: { name?: string } };
        "Monthly Rent QAR"?: { number?: number };
        Status?: { status?: { name?: string } };
        "Commission QAR"?: { number?: number };
        Notes?: { rich_text?: NotionRichText[] };
      };
    }

    const data = (await res.json()) as { results: NotionPageRecord[] };
    return data.results.map((page) => {
      const props = page.properties;
      const titleProp = props["Ticket / Title"]?.title?.[0]?.plain_text || "Untitled";
      const autoId = props["ID"]?.unique_id ? `${props["ID"].unique_id.prefix || "PG"}-${props["ID"].unique_id.number}` : "";
      const ticketIdProp = props["Listing / Ticket ID"]?.rich_text?.[0]?.plain_text || "";
      const cleanTicketId = ticketIdProp || autoId || (titleProp.includes("|") ? titleProp.split("|")[0]?.trim() : page.id.slice(0, 8));
      const cleanTitle = titleProp.includes("|") ? titleProp.split("|")[1]?.trim() : titleProp;
      const contactName = props["Contact Name"]?.rich_text?.[0]?.plain_text || cleanTitle;
      const whatsapp = props["WhatsApp"]?.phone_number || "";
      const waLink = props["WhatsApp Link"]?.url || "";
      const category = props["Category"]?.select?.name || "Tenant Ticket";
      const microZone = props["Micro-Zone"]?.select?.name || "";
      const hub = props["Target Hub"]?.select?.name || "Doha Qatar";
      const roomType = props["Room Type"]?.select?.name || "";
      const rent = props["Monthly Rent QAR"]?.number || 0;
      const status = props["Status"]?.status?.name || "New Lead";
      const commission = props["Commission QAR"]?.number || 0;
      const notes = props["Notes"]?.rich_text?.[0]?.plain_text || "";

      return {
        id: page.id,
        ticketId: cleanTicketId,
        name: contactName || titleProp,
        phone: whatsapp,
        waLink,
        property: roomType,
        neighborhood: `${microZone}, ${hub}`,
        budget: rent ? `${rent} QAR` : "Negotiable",
        status: status.toLowerCase().replace(/\s+/g, "_"),
        rawStatus: status,
        category,
        commission,
        notes,
        createdTime: page.created_time,
      };
    });
  } catch (err) {
    console.error("[NotionSync] Query error:", err);
    return null;
  }
}
