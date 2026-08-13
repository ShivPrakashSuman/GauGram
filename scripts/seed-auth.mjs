/**
 * Makes the existing accounts usable with better-auth.
 *
 *   node --env-file=.env scripts/seed-auth.mjs
 *
 * better-auth keeps credentials in an `account` document rather than on the user
 * row, so accounts created by the old custom auth have no way to sign in. This
 * backfills one credential account per user, reusing the bcrypt hash already
 * stored on `users.password` (auth.ts is configured to verify bcrypt), and seeds
 * the super admin from SUPER_ADMIN_* if it is missing.
 *
 * Safe to run repeatedly — every write is an upsert keyed on the user id.
 */
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");

const dbName = uri.match(/\/([^/?]+)(?:\?|$)/)?.[1];
if (!dbName) throw new Error("MONGODB_URI is missing a database name");

const adminEmail = process.env.SUPER_ADMIN_EMAIL?.trim();
const adminPassword = process.env.SUPER_ADMIN_PASSWORD?.trim();
const adminPhone = process.env.SUPER_ADMIN_PHONE?.trim();

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);
const users = db.collection("users");
const accounts = db.collection("account");

console.log(`→ ${dbName} on ${client.options.hosts?.[0] ?? "cluster"}\n`);

// ---------------------------------------------------------------- phone index
// The unique phone index is not sparse, so the first better-auth signup (which
// has no phone) succeeds and every one after it collides on a null phone.
// listIndexes throws NamespaceNotFound on a database that has never been
// written to, which is exactly the case on a first run.
const existingIndexes = await users.indexes().catch(() => []);
const phoneIndex = existingIndexes.find((i) => i.name === "phone_1");
if (phoneIndex && !phoneIndex.sparse) {
  await users.dropIndex("phone_1");
  await users.createIndex({ phone: 1 }, { unique: true, sparse: true, name: "phone_1" });
  console.log("✓ phone_1 index rebuilt as sparse");
} else {
  console.log("· phone_1 index already sparse");
}

// ---------------------------------------------------------------- super admin
if (adminEmail && adminPassword) {
  const existing = await users.findOne({ email: adminEmail });
  if (!existing) {
    const now = new Date();
    const { insertedId } = await users.insertOne({
      name: "GauGram Super Admin",
      email: adminEmail,
      phone: adminPhone || undefined,
      password: await bcrypt.hash(adminPassword, 12),
      role: "super_admin",
      emailVerified: true,
      isActive: true,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    });
    console.log(`✓ super admin created — ${adminEmail} (${insertedId})`);
  } else {
    // SUPER_ADMIN_PASSWORD is the declared source of truth for this account, so
    // reset the stored hash to match it — the row predates this codebase and
    // carries a password nobody here knows.
    const matches = existing.password
      ? await bcrypt.compare(adminPassword, existing.password)
      : false;

    await users.updateOne(
      { _id: existing._id },
      {
        $set: {
          role: "super_admin",
          isActive: true,
          isDeleted: false,
          emailVerified: true,
          ...(matches ? {} : { password: await bcrypt.hash(adminPassword, 12) }),
          updatedAt: new Date(),
        },
      }
    );
    console.log(
      matches
        ? `· super admin already exists — ${adminEmail} (password already matches)`
        : `✓ super admin password reset to SUPER_ADMIN_PASSWORD — ${adminEmail}`
    );
  }
} else {
  console.log("· SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set, skipping admin seed");
}

// ------------------------------------------------------- credential backfill
const all = await users.find({ isDeleted: { $ne: true } }).toArray();
let linked = 0;
let already = 0;
const skipped = [];

for (const u of all) {
  if (!u.email) {
    skipped.push(`${u.name} (${u.role}) — no email`);
    continue;
  }
  if (!u.password) {
    skipped.push(`${u.name} (${u.role}) — no password hash`);
    continue;
  }

  const existing = await accounts.findOne({ userId: u._id, providerId: "credential" });
  if (existing) {
    // Keep the hash in step with the user row in case it was reset elsewhere.
    if (existing.password !== u.password) {
      await accounts.updateOne(
        { _id: existing._id },
        { $set: { password: u.password, updatedAt: new Date() } }
      );
    }
    already++;
    continue;
  }

  const now = new Date();
  await accounts.insertOne({
    _id: new ObjectId(),
    accountId: u._id.toHexString(),
    providerId: "credential",
    userId: u._id,
    password: u.password,
    createdAt: now,
    updatedAt: now,
  });
  linked++;
}

// better-auth treats a missing emailVerified as unverified; nothing here requires
// verification, but leaving the field unset makes the user rows inconsistent.
await users.updateMany({ emailVerified: { $exists: false } }, { $set: { emailVerified: true } });

console.log(`\n✓ credential accounts created: ${linked}`);
console.log(`· already linked: ${already}`);
if (skipped.length) {
  console.log(`· skipped (cannot sign in with email): ${skipped.length}`);
  for (const s of skipped) console.log(`    - ${s}`);
}

await client.close();
process.exit(0);
