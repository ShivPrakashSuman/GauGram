/**
 * Repairs role linkage for records created before signup/creation wired the
 * pieces together.
 *
 *   node --env-file=.env scripts/backfill-roles.mjs           # report only
 *   node --env-file=.env scripts/backfill-roles.mjs --apply   # make the changes
 *
 * Three things drift apart:
 *   1. Farmers with no `user`, so they can never sign in or see their payments.
 *   2. Accounts with no email — better-auth signs in by email, so a phone-derived
 *      address is needed before a phone login can resolve to them.
 *   3. Customer accounts with no customer profile, so the dashboard cannot see
 *      them and their orders have nothing to attach to.
 *
 * Safe to run repeatedly. Passwords are never invented: a farmer without one
 * gets an account that cannot sign in until an admin sets a password.
 */
import { MongoClient, ObjectId } from 'mongodb';

const APPLY = process.argv.includes('--apply');
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is not set');

const dbName = uri.match(/\/([^/?]+)(?:\?|$)/)?.[1];
if (!dbName) throw new Error('MONGODB_URI is missing a database name');

const phoneLoginEmail = (phone) => `${String(phone).replace(/\D/g, '')}@phone.gaugram.local`;

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);
const users = db.collection('users');
const farmers = db.collection('farmers');
const customers = db.collection('customers');

console.log(`→ ${dbName}${APPLY ? '' : '   (dry run — pass --apply to write)'}\n`);

const planned = [];
const plan = (line) => {
  planned.push(line);
  console.log(`  ${APPLY ? '✓' : '·'} ${line}`);
};

/* ---------------------------------------------- farmers without an account */
console.log('Farmers without a login account');
let any = false;
for (const f of await farmers.find({ isDeleted: { $ne: true } }).toArray()) {
  if (f.user) continue;
  any = true;

  // Reuse an existing account on the same phone rather than creating a second
  // one — but only if it is already a farmer account. Two different people can
  // share a phone number, and linking a farmer profile to, say, a customer's
  // account would hand that customer the farmer's payment ledger.
  const existing = f.phone ? await users.findOne({ phone: f.phone }) : null;
  if (existing && existing.role === 'farmer') {
    plan(`${f.name}: link to existing farmer account ${existing.email || existing.phone}`);
    if (APPLY) await farmers.updateOne({ _id: f._id }, { $set: { user: existing._id } });
    continue;
  }
  if (existing) {
    plan(
      `${f.name}: CONFLICT — phone ${f.phone} already belongs to "${existing.name}" (${existing.role}). ` +
        `Give the farmer a different phone, then re-run.`
    );
    continue;
  }

  if (!f.phone) {
    plan(`${f.name}: SKIPPED — no phone to build an account from`);
    continue;
  }

  plan(`${f.name}: create account ${phoneLoginEmail(f.phone)} (no password until an admin sets one)`);
  if (APPLY) {
    const now = new Date();
    const { insertedId } = await users.insertOne({
      name: f.name,
      phone: f.phone,
      email: f.email?.trim()?.toLowerCase() || phoneLoginEmail(f.phone),
      role: 'farmer',
      emailVerified: true,
      isActive: true,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    });
    await farmers.updateOne({ _id: f._id }, { $set: { user: insertedId } });
  }
}
if (!any) console.log('  · none');

/* ------------------------------------------------- accounts with no email */
console.log('\nAccounts with no email (cannot sign in until one exists)');
any = false;
for (const u of await users.find({ isDeleted: { $ne: true } }).toArray()) {
  if (u.email || !u.phone) continue;
  any = true;
  plan(`${u.name} (${u.role}): set login email ${phoneLoginEmail(u.phone)}`);
  if (APPLY) {
    await users.updateOne(
      { _id: u._id },
      { $set: { email: phoneLoginEmail(u.phone), emailVerified: true, updatedAt: new Date() } }
    );
  }
}
if (!any) console.log('  · none');

/* --------------------------------------- customer accounts with no profile */
console.log('\nCustomer accounts with no customer profile');
any = false;
for (const u of await users.find({ role: 'customer', isDeleted: { $ne: true } }).toArray()) {
  const profile = await customers.findOne({ $or: [{ user: u._id }, { userId: u._id }] });
  if (profile) continue;
  any = true;
  plan(`${u.name}: create customer profile`);
  if (APPLY) {
    const now = new Date();
    await customers.insertOne({
      _id: new ObjectId(),
      user: u._id,
      userId: u._id,
      name: u.name || 'Customer',
      email: u.email,
      phone: u.phone || '',
      status: 'active',
      totalOrders: 0,
      totalSpent: 0,
      createdAt: now,
      updatedAt: now,
    });
  }
}
if (!any) console.log('  · none');

console.log(
  `\n${APPLY ? 'Applied' : 'Would apply'} ${planned.length} change${planned.length === 1 ? '' : 's'}.`
);
if (!APPLY && planned.length) console.log('Re-run with --apply to write them.');

await client.close();
process.exit(0);
