import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { fail, requireUser } from '@/lib/api-crud';
import { MANAGER_ROLES } from '@/lib/constants';

const ENDPOINT = 'https://upload.imagekit.io/api/v1/files/upload';
const MAX_BYTES = 10 * 1024 * 1024;

// Uploads are proxied through the server so the ImageKit private key never
// reaches the browser.
export async function POST(request: Request) {
  try {
    const { res } = await requireUser(request, MANAGER_ROLES);
    if (res) return res;

    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) return fail('Image uploads are not configured (IMAGEKIT_PRIVATE_KEY missing)', 503);

    const incoming = await request.formData();
    const file = incoming.get('file');
    if (!(file instanceof File)) return fail('No file was uploaded', 400);
    if (file.size > MAX_BYTES) return fail('File must be 10MB or smaller', 413);

    const folder = String(incoming.get('folder') || 'uploads');
    const safeName = file.name.replace(/[^\w.\-]/g, '_') || 'upload';

    const form = new FormData();
    form.append('file', file);
    form.append('fileName', `${Date.now()}-${safeName}`);
    form.append('folder', `/gaugram/${folder}`);
    form.append('useUniqueFileName', 'true');

    const auth = Buffer.from(`${privateKey}:`).toString('base64');
    const upstream = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}` },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });

    const result = await upstream.json();
    if (!upstream.ok) return fail(result?.message || 'Upload failed', upstream.status);

    return NextResponse.json({
      status: true,
      message: 'Uploaded',
      data: { url: result.url, fileId: result.fileId, name: result.name },
    });
  } catch (error: any) {
    return fail(error.message, 400);
  }
}
