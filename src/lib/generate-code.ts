/** The slice of a mongoose model this needs — any of them will do. */
interface CodedModel {
  countDocuments(filter: Record<string, unknown>): Promise<number>;
  exists(filter: Record<string, unknown>): Promise<unknown>;
}

/**
 * Allocates the next free `FR-0007` style code for a collection.
 *
 * `farmerCode` and `employeeCode` carry a unique index that predates the
 * `sparse` flag now in the schema, and MongoDB never rebuilds an index because
 * the model changed. A document that simply omits the field is therefore still
 * indexed — under `null` — so the first such row takes that slot and every
 * later one is rejected with a duplicate-key error ("That farmerCode is already
 * in use"), even though nobody typed a code. Giving every new row a code of its
 * own keeps the field off `null` whichever way the live index was built.
 *
 * `scripts/fix-code-indexes.mjs` repairs the index and the existing rows.
 */
export async function nextCode(model: CodedModel, field: string, prefix: string) {
  const taken = await model.countDocuments({});
  for (let attempt = 1; attempt <= 50; attempt++) {
    const code = `${prefix}-${String(taken + attempt).padStart(4, '0')}`;
    if (!(await model.exists({ [field]: code }))) return code;
  }
  // Only reachable if 50 consecutive codes are taken; a timestamp is unique
  // enough to still get the record saved.
  return `${prefix}-${Date.now()}`;
}
