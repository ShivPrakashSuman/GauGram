import { connectDB } from '@/lib/db';
import { CmsSetting } from '@/lib/models';

export async function readCmsSection(section: string) {
  await connectDB();
  const doc = await CmsSetting.findOne({ section, isActive: { $ne: false } }).lean();
  return (doc as { data?: Record<string, unknown> } | null)?.data ?? {};
}
