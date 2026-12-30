import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuthenticatedSession } from '@/lib/auth';
import { transliterateArabicName } from '@/lib/transliterate';

const MAX_NAME_LENGTH = 120;

export async function POST(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { nameAr } = await request.json();

    if (!nameAr || typeof nameAr !== 'string' || !nameAr.trim()) {
      return NextResponse.json({ nameEn: '', source: 'empty' });
    }

    const cleanNameAr = nameAr.trim().slice(0, MAX_NAME_LENGTH);

    // Optional cloud AI transliteration (can be disabled via ai_transliteration_enabled = 'false')
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      const toggle = await prisma.labSetting
        .findUnique({ where: { key: 'ai_transliteration_enabled' }, select: { value: true } })
        .catch(() => null);
      const cloudAllowed = toggle?.value !== 'false';

      if (cloudAllowed) {
        try {
          const prompt = `Translate and phonetically transliterate this Egyptian Arabic patient name into standard English medical record format (Romanized Latin characters, Title Case, first name middle names last name, standard Egyptian spelling like Mohamed, Ahmed, Mahmoud, Abdelrahman, etc.). Return ONLY the English name without punctuation, quotes, or explanations:\n"${cleanNameAr}"`;

          const res = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
              },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
              }),
              signal: AbortSignal.timeout(3000),
            }
          );

          if (res.ok) {
            const data = await res.json();
            const generated = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            if (generated && !generated.includes('\n')) {
              return NextResponse.json({
                nameEn: generated.replace(/[".]/g, '').trim().slice(0, MAX_NAME_LENGTH),
                source: 'gemini-ai',
              });
            }
          }
        } catch (geminiErr) {
          console.warn('Gemini API call skipped or timed out, falling back to local engine:', geminiErr);
        }
      }
    }

    // High accuracy offline Egyptian phonetic engine
    const nameEn = transliterateArabicName(cleanNameAr);

    return NextResponse.json({
      nameEn,
      source: 'offline-phonetic',
    });
  } catch (error) {
    console.error('POST /api/ai/transliterate error:', error);
    return NextResponse.json({ error: 'Transliteration failed' }, { status: 500 });
  }
}
