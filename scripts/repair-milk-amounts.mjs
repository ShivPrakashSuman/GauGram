/**
 * Repairs milk collection amounts saved by the old pricing bug, and rebuilds
 * every farmer's balance from the rows behind it.
 *
 *   node --env-file=.env scripts/repair-milk-amounts.mjs                    # report only
 *   node --env-file=.env scripts/repair-milk-amounts.mjs --apply            # fix what can be derived
 *   node --env-file=.env scripts/repair-milk-amounts.mjs --apply --fixed-rate 50
 *
 * Two different mistakes are in the data:
 *   1. Fixed-price entries were saved with rate 0 and amount ₹0 — the API only
 *      ever read `ratePerLiter` while the form posts `fixedPricePerLiter`, so
 *      the price the admin typed was dropped. That price cannot be recovered;
 *      pass --fixed-rate to fill those in, or edit them in the dashboard.
 *   2. FAT/SNF entries were saved as quantity × rate instead of
 *      quantity × FAT % × rate, so they are short by a factor of the FAT
 *      reading. Those are recomputed from the entry's own fields.
 *
 * The formula mirrors src/lib/milk-pricing.ts, which both the API and the entry
 * form now use.
 */
import { MongoClient } from 'mongodb';

const APPLY = process.argv.includes('--apply');
const rateArg = process.argv.indexOf('--fixed-rate');
const FIXED_RATE = rateArg > -1 ? Number(process.argv[rateArg + 1]) : 0;

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is not set');
const dbName = uri.match(/\/([^/?]+)(?:\?|$)/)?.[1];
if (!dbName) throw new Error('MONGODB_URI is missing a database name');

const FAT_RATE_TIERS = [
  { minFat: 0, maxFat: 3.5, baseRate: 2 },
  { minFat: 3.5, maxFat: 4.5, baseRate: 2.5 },
  { minFat: 4.5, maxFat: 5.5, baseRate: 3 },
  { minFat: 5.5, maxFat: 6.5, baseRate: 3.5 },
  { minFat: 6.5, maxFat: 100, baseRate: 4 },
];
const defaultPerFatRate = (fat) =>
  (FAT_RATE_TIERS.find((t) => fat >= t.minFat && fat < t.maxFat) ?? FAT_RATE_TIERS.at(-1)).baseRate;

const round2 = (n) => Math.round(n * 100) / 100;

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);
const collections = db.collection('milkcollections');
const payments = db.collection('farmerpayments');
const farmers = db.collection('farmers');

console.log(`→ ${dbName}${APPLY ? '' : '   (dry run — pass --apply to write)'}\n`);

let fixedCount = 0;
let missingRate = 0;

console.log('Entries whose stored amount does not match their own figures');
for (const c of await collections.find({}).sort({ collectionDate: 1 }).toArray()) {
  const qty = Number(c.quantity) || 0;
  const fixed = c.pricingType === 'fixed';
  let rate = Number(c.ratePerLiter) || 0;
  const fat = Number(c.fatPercentage) || 0;

  if (fixed && rate <= 0) {
    if (!FIXED_RATE) {
      missingRate++;
      console.log(
        `  ! ${String(c.collectionDate).slice(0, 15)}  ${qty} L fixed-price — price was never saved (amount ₹${c.totalAmount ?? 0})`
      );
      continue;
    }
    rate = FIXED_RATE;
  }

  const snfBonus = fixed ? 0 : Number(c.snfBonus) || 0;
  const effectiveRate = fixed ? rate : rate > 0 ? rate : defaultPerFatRate(fat);
  const expected = round2(fixed ? qty * effectiveRate : qty * fat * effectiveRate + snfBonus);
  const stored = round2(Number(c.totalAmount) || 0);

  if (Math.abs(expected - stored) < 0.01 && rate === (Number(c.ratePerLiter) || 0)) continue;

  fixedCount++;
  console.log(
    `  ${APPLY ? '✓' : '·'} ${String(c.collectionDate).slice(0, 15)}  ${qty} L ${
      fixed ? `@ ₹${effectiveRate}/L` : `× ${fat}% × ₹${effectiveRate}`
    }   ₹${stored} → ₹${expected}`
  );
  if (APPLY) {
    await collections.updateOne(
      { _id: c._id },
      { $set: { ratePerLiter: effectiveRate, snfBonus, totalAmount: expected, updatedAt: new Date() } }
    );
  }
}
if (!fixedCount && !missingRate) console.log('  · every entry already matches');
if (missingRate) {
  console.log(
    `\n  ${missingRate} fixed-price entries have no price saved. Re-run with --fixed-rate <₹ per litre>\n  to fill them, or edit them from Dashboard → Milk Collection.`
  );
}

/* ------------------------------------- rebuild the running totals per farmer */
console.log('\nFarmer balances rebuilt from collections and payments');
for (const f of await farmers.find({ isDeleted: { $ne: true } }).toArray()) {
  const [milk] = await collections
    .aggregate([
      { $match: { farmer: f._id } },
      { $group: { _id: null, qty: { $sum: '$quantity' }, earned: { $sum: '$totalAmount' } } },
    ])
    .toArray();
  const [paid] = await payments
    .aggregate([{ $match: { farmer: f._id } }, { $group: { _id: null, paid: { $sum: '$amount' } } }])
    .toArray();

  const qty = round2(milk?.qty ?? 0);
  const earned = round2(milk?.earned ?? 0);
  const totalPaid = round2(paid?.paid ?? 0);
  const balance = round2(earned - totalPaid);

  const changed =
    round2(Number(f.balance) || 0) !== balance ||
    round2(Number(f.totalPaid) || 0) !== totalPaid ||
    round2(Number(f.totalMilkCollected) || 0) !== qty;

  console.log(
    `  ${changed ? (APPLY ? '✓' : '·') : ' '} ${f.name}: ${qty} L · earned ₹${earned} · paid ₹${round2(Number(f.totalPaid) || 0)} → ₹${totalPaid} · balance ₹${f.balance ?? 0} → ₹${balance}`
  );
  if (round2(Number(f.totalPaid) || 0) > totalPaid) {
    // The old screens only flipped a flag when a month was settled, so there is
    // no payment row to keep. Anything already handed over has to be re-entered
    // from Dashboard → Farmers → Pay, or it will not show in the khata.
    console.log(`      note: ₹${round2(Number(f.totalPaid) || 0)} was recorded as paid with no payment entry behind it`);
  }
  if (APPLY && changed) {
    await farmers.updateOne(
      { _id: f._id },
      { $set: { totalMilkCollected: qty, totalPaid, balance, updatedAt: new Date() } }
    );
  }
}

console.log(`\n${APPLY ? 'Applied.' : 'Dry run — re-run with --apply to write.'}`);
await client.close();
process.exit(0);
