import { connectDB } from '@/lib/db';
import { AppSetting } from '@/lib/models';
import { ok, fail, requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

// Full settings map, including groups the public route hides.
export async function GET(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const rows = await AppSetting.find({}, { key: 1, value: 1, group: 1 }).lean();
    const data: Record<string, unknown> = {};
    for (const r of rows as { key: string; value: unknown }[]) data[r.key] = r.value;

    return ok(data, 'Fetched');
  } catch (error: any) {
    return fail(error.message);
  }
}

export async function POST(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;
    await connectDB();

    const { key, value, group } = await request.json();
    if (!key) return fail('key is required', 400);

    const doc = await AppSetting.findOneAndUpdate(
      { key },
      { $set: { value, ...(group ? { group } : {}) }, $setOnInsert: { type: 'global' } },
      { upsert: true, new: true }
    );

    return ok(doc, 'Saved');
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
