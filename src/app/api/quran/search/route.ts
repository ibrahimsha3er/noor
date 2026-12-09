import { NextResponse } from "next/server";
import { searchSurahs, searchVerses } from "@/lib/quran";

/**
 * Quran search endpoint. Read-only, no user data, so it is safe to cache.
 * The query is capped and the result set is bounded to keep the response small.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").slice(0, 120).trim();

  if (query.length < 2) {
    return NextResponse.json({ query, total: 0, hits: [], surahs: [] });
  }

  const { total, hits } = searchVerses(query, 24);
  const surahs = searchSurahs(query)
    .slice(0, 6)
    .map((s) => ({ number: s.number, name: s.name, englishName: s.englishName, ayahCount: s.ayahCount }));

  return NextResponse.json(
    {
      query,
      total,
      hits: hits.map((hit) => ({ ...hit.verse, match: hit.match })),
      surahs,
    },
    { headers: { "cache-control": "public, max-age=60, s-maxage=600" } },
  );
}
