/**
 * Repairs the unique index behind "That farmerCode is already in use".
 *
 *   node --env-file=.env scripts/fix-code-indexes.mjs           # report only
 *   node --env-file=.env scripts/fix-code-indexes.mjs --apply   # make the changes
 *
 * `farmers.farmerCode` and `employees.employeeCode` carry a unique index that
 * was created before the schema marked it sparse, and MongoDB never rebuilds an
 * index because a model changed. A document that leaves the field out is still
 * indexed — under `null` — so the first code-less row takes that slot and every
 * later one is rejected as a duplicate, for a code nobody typed.
 *
 * Two fixes, in order:
 *   1. Give every existing row without a code one of its own.
 *   2. Replace the index with a partial one, unique only where a code exists.
 *
 * Safe to run repeatedly. Orphaned accounts left behind by the failed inserts
 * are reported, never deleted — removing an account is the admin's call.
 */
import { MongoClient } from 'mongodb';

const APPLY = process.argv.includes('--apply');
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is not set');

const dbName = uri.match(/\/([^/?]+)(?:\?|$)/)?.[1];
if (!dbName) throw new Error('MONGODB_URI is missing a database name');

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);

console.log(`→ ${dbName}${APPLY ? '' : '   (dry run — pass --apply to write)'}\n`);

let planned = 0;
const plan = (line) => {
  planned++;
  console.log(`  ${APPLY ? '✓' : '·'} ${line}`);
};

async function repair(collectionName, field, prefix) {
  console.log(`${collectionName}.${field}`);
  const collection = db.collection(collectionName);

  /* ------------------------------------------------ rows without a code */
  const missing = await collection
    .find({ $or: [{ [field]: { $exists: false } }, { [field]: null }, { [field]: '' }] })
    .toArray();

  let counter = await collection.countDocuments({});
  for (const doc of missing) {
    let code;
    do {
      counter++;
      code = `${prefix}-${String(counter).padStart(4, '0')}`;
    } while (await collection.findOne({ [field]: code }));

    plan(`${doc.name ?? doc._id}: set ${field} ${code}`);
    if (APPLY) await collection.updateOne({ _id: doc._id }, { $set: { [field]: code } });
  }

  /* ------------------------------------------------------------- index */
  const indexes = await collection.indexes();
  const existing = indexes.find((i) => i.name === `${field}_1`);
  const alreadyPartial = existing?.unique && existing?.partialFilterExpression;

  if (alreadyPartial) {
    console.log(`  · index already unique-where-present`);
  } else {
    plan(`rebuild index ${field}_1 as unique only where ${field} is a string`);
    if (APPLY) {
      if (existing) await collection.dropIndex(`${field}_1`);
      await collection.createIndex(
        { [field]: 1 },
        { unique: true, partialFilterExpression: { [field]: { $type: 'string' } } }
      );
    }
  }
  console.log('');
}

await repair('farmers', 'farmerCode', 'FR');
await repair('employees', 'employeeCode', 'EMP');

/* ------------------------------- accounts the failed inserts left behind */
console.log('Accounts with no profile row (left over from failed registrations)');
const users = db.collection('users');
let orphans = 0;
for (const u of await users.find({ role: { $in: ['farmer', 'employee'] } }).toArray()) {
  const collection = u.role === 'farmer' ? 'farmers' : 'employees';
  if (await db.collection(collection).findOne({ user: u._id })) continue;
  orphans++;
  console.log(`  ! ${u.name} (${u.phone ?? u.email}) — ${u.role} account with no ${collection} row`);
}
if (!orphans) console.log('  · none');
else console.log(`  Re-register these people, or delete the accounts from Dashboard → Users.`);

console.log(`\n${APPLY ? 'Applied' : 'Would apply'} ${planned} change${planned === 1 ? '' : 's'}.`);
if (!APPLY && planned) console.log('Re-run with --apply to write them.');

await client.close();
process.exit(0);
