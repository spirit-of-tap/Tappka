import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { getCurrentUserProfile } from '@/lib/auth-helpers';
import {
  FEEDBACK_IMAGE_EXTENSIONS,
  FEEDBACK_LIMITS,
  feedbackImagePrefix,
  isFeedbackImageType,
} from '@/lib/feedback/limits';
import { uploadFile } from '@/lib/storage/service';
import { getPublicStorageUrl } from '@/lib/storage/public-url';
import { serverLogger } from '@/lib/server-logger';

const IMAGE_BUCKET = 'images';
/** Screenshots are immutable (unique key per upload). */
const IMAGE_CACHE_SECONDS = '31536000';

/**
 * Uploads one screenshot for a feedback idea. The bucket is public because the
 * image is embedded in a public GitHub issue anyway.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub } : null;
    if (!user) return NextResponse.json({ error: 'Neautorizováno' }, { status: 401 });

    const profile = await getCurrentUserProfile(supabase, { user });
    if (!profile) return NextResponse.json({ error: 'Profil nenalezen' }, { status: 403 });

    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Chybí obrázek' }, { status: 400 });
    }
    if (!isFeedbackImageType(file.type)) {
      return NextResponse.json({ error: 'Povolené formáty: PNG, JPEG, WebP, GIF' }, { status: 400 });
    }
    if (file.size > FEEDBACK_LIMITS.maxImageBytes) {
      return NextResponse.json(
        { error: `Obrázek může mít nejvýš ${FEEDBACK_LIMITS.maxImageBytes / 1024 / 1024} MB` },
        { status: 400 },
      );
    }

    const key = `${feedbackImagePrefix(profile.id)}${Date.now()}-${randomUUID()}.${FEEDBACK_IMAGE_EXTENSIONS[file.type]}`;
    await uploadFile(IMAGE_BUCKET, key, Buffer.from(await file.arrayBuffer()), file.type, {
      upsert: false,
      cacheControl: IMAGE_CACHE_SECONDS,
    });

    return NextResponse.json({ data: { key, url: getPublicStorageUrl(IMAGE_BUCKET, key) } }, { status: 201 });
  } catch (error) {
    serverLogger.console.error('POST /api/feedback/images error:', error);
    return NextResponse.json({ error: 'Obrázek se nepodařilo nahrát' }, { status: 500 });
  }
}
