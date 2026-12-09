import { NextResponse } from "next/server";
import { resolveSurahAudio } from "@/lib/audio";

/**
 * Returns every ayah file of one surah for a reciter, so the reader can cache the
 * recitation for offline listening. Read-only and cacheable.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const recitation = Number(searchParams.get("recitation") ?? "7");
  const surah = Number(searchParams.get("surah") ?? "");

  if (!Number.isInteger(recitation) || !Number.isInteger(surah) || surah < 1 || surah > 114) {
    return NextResponse.json({ error: "invalid recitation or surah" }, { status: 400 });
  }

  const files = await resolveSurahAudio(recitation, surah);
  if (!files.length) return NextResponse.json({ error: "no audio for this surah" }, { status: 404 });

  return NextResponse.json(
    { recitation, surah, files },
    { headers: { "cache-control": "public, max-age=86400, s-maxage=604800" } },
  );
}
