import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { auth } from "@/auth";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

async function uploadRoomPhotoToCloudinary(
  buffer: Buffer,
  mimeType: string,
  ext: string,
  publicId: string
): Promise<string | null> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "prop-grower/rooms";
  const signPayload = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(signPayload).digest("hex");

  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(buffer)], { type: mimeType }),
    `${publicId}.${ext}`
  );
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("public_id", publicId);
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

export async function POST(request: NextRequest) {
  await connection();
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Authentication required to upload room photos." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const rawFile = formData.get("file");

    if (!(rawFile instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required under form field 'file'." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_IMAGE_TYPES[rawFile.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or AVIF images are allowed." },
        { status: 400 }
      );
    }

    if (rawFile.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image size must be 8 MB or smaller." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await rawFile.arrayBuffer());
    const safeStem = rawFile.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .toLowerCase()
      .slice(0, 32) || "room";
    const publicId = `room-${safeStem}-${Date.now().toString(36)}`;

    const cloudUrl = await uploadRoomPhotoToCloudinary(
      buffer,
      rawFile.type,
      ext,
      publicId
    );
    if (cloudUrl) {
      return NextResponse.json({
        success: true,
        url: cloudUrl,
        storage: "cloudinary",
      });
    }

    if (process.env.VERCEL) {
      return NextResponse.json(
        {
          error:
            "Cloud media upload requires CLOUDINARY env vars on Vercel. Please paste a hosted image link instead.",
        },
        { status: 400 }
      );
    }

    const uploadDir = path.resolve(
      /*turbopackIgnore: true*/ process.cwd(),
      "public",
      "room-media"
    );
    fs.mkdirSync(/*turbopackIgnore: true*/ uploadDir, { recursive: true });
    const fileName = `${publicId}.${ext}`;
    const targetPath = path.join(uploadDir, fileName);
    fs.writeFileSync(/*turbopackIgnore: true*/ targetPath, buffer);

    return NextResponse.json({
      success: true,
      url: `/room-media/${fileName}`,
      storage: "local",
    });
  } catch (err) {
    console.error("POST /api/rooms/upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload room image." },
      { status: 500 }
    );
  }
}
