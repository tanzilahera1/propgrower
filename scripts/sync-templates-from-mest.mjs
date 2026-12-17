import fs from "fs";
import path from "path";
import mongoose from "mongoose";

function readEnvUri(envPath, key = "MONGODB_URI") {
  if (!fs.existsSync(envPath)) return null;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  const match = lines.find((l) => l.startsWith(`${key}=`));
  if (!match) return null;
  return match.slice(key.length + 1).trim().replace(/^["']|["']$/g, "");
}

async function run() {
  const cwd = process.cwd();
  const targetUri =
    process.env.MONGODB_URI || readEnvUri(path.join(cwd, ".env.local"));
  const sourceUri =
    process.env.MEST_MONGODB_URI ||
    readEnvUri(path.resolve(cwd, "../mest/.env.local"));

  if (!sourceUri) {
    throw new Error(
      "Could not find MEST source MONGODB_URI (set MEST_MONGODB_URI or have ../mest/.env.local)"
    );
  }
  if (!targetUri) {
    throw new Error("Could not find PropGrower MONGODB_URI in .env.local");
  }

  console.log("Connecting to MEST source database...");
  const sourceConn = await mongoose.createConnection(sourceUri).asPromise();

  console.log("Connecting to PropGrower target database...");
  const targetConn = await mongoose.createConnection(targetUri).asPromise();

  try {
    const sourceProducts = await sourceConn.db
      .collection("productcollections")
      .find({ category: "website", status: "published" })
      .toArray();

    console.log(`Found ${sourceProducts.length} published website templates in MEST DB.`);

    if (sourceProducts.length === 0) {
      console.log("Nothing to sync.");
      return;
    }

    const targetCol = targetConn.db.collection("templateproducts");

    // Ensure unique slug index
    await targetCol.createIndex({ slug: 1 }, { unique: true });

    let upserted = 0;
    let modified = 0;

    for (const item of sourceProducts) {
      const { _id, ...rest } = item;
      const res = await targetCol.updateOne(
        { slug: rest.slug },
        { $set: rest },
        { upsert: true }
      );
      if (res.upsertedCount > 0) upserted++;
      if (res.modifiedCount > 0) modified++;
    }

    const total = await targetCol.countDocuments({ status: "published" });
    console.log(
      `Sync complete! Upserted: ${upserted}, Updated: ${modified}, Total published in PropGrower DB: ${total}`
    );
  } finally {
    await sourceConn.close();
    await targetConn.close();
  }
}

run().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
