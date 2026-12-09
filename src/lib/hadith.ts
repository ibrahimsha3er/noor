/**
 * Hadith come live from HadeethEnc (IslamHouse). Nothing is stored locally: the app
 * shows the text, grade, attribution and reference exactly as the source returns them,
 * and shows nothing when the source returns nothing.
 */

const BASE = "https://hadeethenc.com/api/v1";

export type HadithCategory = { id: string; title: string; count: number };
export type HadithSummary = { id: string; title: string };
export type HadithDetail = {
  id: string;
  title: string;
  text: string;
  intro: string;
  attribution: string;
  grade: string;
  explanation: string;
  hints: string[];
  reference: string;
};

const headers = { Accept: "application/json", "User-Agent": "NOOR/1.0" };

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { headers, next: { revalidate: 86_400 } });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export const HADITH_SOURCE = {
  name: "HadeethEnc",
  publisher: "IslamHouse.com",
  site: "https://hadeethenc.com",
  api: BASE,
};

export async function getHadithCategories(lang: string): Promise<HadithCategory[]> {
  const data = await getJson<Array<{ id: string; title: string; hadeeths_count: string; parent_id: string | null }>>(
    `${BASE}/categories/list/?language=${lang === "ar" ? "ar" : "en"}`,
  );
  if (!data) return [];
  return data
    .filter((item) => !item.parent_id)
    .map((item) => ({ id: item.id, title: item.title, count: Number(item.hadeeths_count) || 0 }))
    .filter((item) => item.count > 0);
}

export async function getHadithList(lang: string, category: string, page: number): Promise<HadithSummary[]> {
  const data = await getJson<{ data?: Array<{ id: string; title: string }> }>(
    `${BASE}/hadeeths/list/?language=${lang === "ar" ? "ar" : "en"}&category_id=${encodeURIComponent(category)}&page=${page}&per_page=20`,
  );
  return (data?.data ?? []).map((item) => ({ id: String(item.id), title: item.title }));
}

export async function getHadith(lang: string, id: string): Promise<HadithDetail | null> {
  const data = await getJson<{
    id?: string;
    title?: string;
    hadeeth?: string;
    hadeeth_intro?: string;
    attribution?: string;
    grade?: string;
    explanation?: string;
    hints?: string[];
    reference?: string;
  }>(`${BASE}/hadeeths/one/?language=${lang === "ar" ? "ar" : "en"}&id=${encodeURIComponent(id)}`);
  if (!data?.hadeeth) return null;
  return {
    id: String(data.id ?? id),
    title: data.title ?? "",
    text: data.hadeeth,
    intro: data.hadeeth_intro ?? "",
    attribution: data.attribution ?? "",
    grade: data.grade ?? "",
    explanation: data.explanation ?? "",
    hints: Array.isArray(data.hints) ? data.hints : [],
    reference: data.reference ?? "",
  };
}

/**
 * One real hadith for the home page: first item of the first categories that
 * actually return data. Returns null when the source is unreachable, and the
 * home card then shows an honest "source unavailable" state instead of a stub.
 */
export async function getFeaturedHadith(lang: string): Promise<HadithDetail | null> {
  const categories = await getHadithCategories(lang);
  for (const category of categories.slice(0, 3)) {
    const list = await getHadithList(lang, category.id, 1);
    if (!list.length) continue;
    const detail = await getHadith(lang, list[0].id);
    if (detail && detail.text) return detail;
  }
  return null;
}
