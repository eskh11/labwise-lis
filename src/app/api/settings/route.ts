import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession, requireAuthenticatedSession } from '@/lib/auth';
import {
  BACKUP_SETTING_KEYS,
  RESTRICTED_SETTINGS_PREFIX,
  SECRET_SETTING_KEYS,
  filterPublicSettings,
} from '@/lib/backupService';

function isRestrictedSettingKey(key: string): boolean {
  return (
    SECRET_SETTING_KEYS.has(key) ||
    key.startsWith(RESTRICTED_SETTINGS_PREFIX) ||
    key.startsWith('report_drive_') ||
    key === BACKUP_SETTING_KEYS.LOCAL_MIRROR_DIR
  );
}

export async function GET() {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const settings = await prisma.labSetting.findMany({
      orderBy: { key: 'asc' },
    });
    return NextResponse.json(filterPublicSettings(settings));
  } catch (error) {
    console.error('Error fetching lab settings:', error);
    return NextResponse.json({ error: 'Failed to load lab settings' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    // body can be an array of { key, value, category } or a single object { [key]: value } or { key, value }

    if (Array.isArray(body)) {
      for (const item of body) {
        if (item.key && !isRestrictedSettingKey(String(item.key))) {
          await prisma.labSetting.upsert({
            where: { key: item.key },
            update: { value: String(item.value), ...(item.category && { category: item.category }) },
            create: { key: item.key, value: String(item.value), category: item.category || 'general' },
          });
        }
      }
    } else if (body.key && body.value !== undefined) {
      if (!isRestrictedSettingKey(String(body.key))) {
        await prisma.labSetting.upsert({
          where: { key: body.key },
          update: { value: String(body.value), ...(body.category && { category: body.category }) },
          create: { key: body.key, value: String(body.value), category: body.category || 'general' },
        });
      }
    } else {
      // Key-value map format: { lab_name_en: "...", lab_address: "..." }
      for (const [key, value] of Object.entries(body)) {
        if (isRestrictedSettingKey(key)) continue;
        await prisma.labSetting.upsert({
          where: { key },
          update: { value: String(value) },
          create: { key, value: String(value), category: 'general' },
        });
      }
    }

    const updated = await prisma.labSetting.findMany();
    return NextResponse.json(filterPublicSettings(updated));
  } catch (error) {
    console.error('Error saving lab settings:', error);
    return NextResponse.json({ error: 'Failed to save lab settings' }, { status: 500 });
  }
}
