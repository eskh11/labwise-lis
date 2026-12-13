import { NextResponse } from 'next/server';
import { requireAuthenticatedSession } from '@/lib/auth';
import { transliterateArabicName } from '@/lib/transliterate';

export async function POST(request: Request) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { nameAr } = await request.json();

    if (!nameAr || typeof nameAr !== 'string' || !nameAr.trim()) {
      return NextResponse.json({ nameEn: '', source: 'empty' });
    }

    const cleanNameAr = nameAr.trim();

    // Check if user has configured GEMINI_API_KEY for cloud AI transliteration
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const prompt = `Translate and phonetically transliterate this Egyptian Arabic patient name into standard English medical record format (Romanized Latin characters, Title Case, first name middle names last name, standard Egyptian spelling like Mohamed, Ahmed, Mahmoud, Abdelrahman, etc.). Return ONLY the English name without punctuation, quotes, or explanations:\n"${cleanNameAr}"`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
            signal: AbortSignal.timeout(3000), // Quick timeout so UI never hangs
          }
        );

        if (res.ok) {
          const data = await res.json();
          const generated = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (generated && !generated.includes('\n')) {
            return NextResponse.json({
              nameEn: generated.replace(/[".]/g, '').trim(),
              source: 'gemini-ai',
            });
          }
        }
      } catch (geminiErr) {
        // Fall back to offline transliteration engine
        console.warn('Gemini API call skipped or timed out, falling back to local engine:', geminiErr);
      }
    }

    // High accuracy offline Egyptian phonetic engine
    const nameEn = transliterateArabicName(cleanNameAr);

    return NextResponse.json({
      nameEn,
      source: 'offline-phonetic',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
