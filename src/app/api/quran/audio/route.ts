import { NextResponse } from "next/server";
import { resolveAyahAudio } from "@/lib/audio";

/**
 * Resolves the recitation file for one ayah through the Quran.com API.
 * Read-only and cacheable: the same ayah + reciter always yields the same file.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const recitation = Number(searchParams.get("recitation") ?? "7");
  const key = searchParams.get("ayah") ?? "";
  const [surah, ayah] = key.split(":").map(Number);

  if (!Number.isInteger(recitation) || !Number.isInteger(surah) || !Number.isInteger(ayah) || surah < 1 || surah > 114 || ayah < 1 || ayah > 286) {
    return NextResponse.json({ error: "invalid recitation or ayah" }, { status: 400 });
  }

  const url = await resolveAyahAudio(recitation, surah, ayah);
  if (!url) return NextResponse.json({ error: "no audio for this ayah" }, { status: 404 });

  return NextResponse.json(
    { url, verse_key: `${surah}:${ayah}`, recitation },
    { headers: { "cache-control": "public, max-age=86400, s-maxage=604800" } },
  );
}
