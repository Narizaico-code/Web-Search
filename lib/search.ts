export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: "duckduckgo" | "wikipedia";
}

export interface InstantAnswer {
  title: string;
  text: string;
  url: string;
  source: string;
}

export interface SearchResponse {
  query: string;
  answer: InstantAnswer | null;
  results: SearchResult[];
  providers: SearchResult["source"][];
}

const DDG_ENDPOINT = "https://api.duckduckgo.com/";
const WIKIPEDIA_ENDPOINT = "https://en.wikipedia.org/w/api.php";
const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const MAX_RESULTS = 15;

/** Decode a minimal set of HTML entities and strip any remaining tags. */
export function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface DuckDuckGoRelatedTopic {
  FirstURL?: string;
  Text?: string;
  Topics?: DuckDuckGoRelatedTopic[];
}

function flattenRelatedTopics(
  topics: DuckDuckGoRelatedTopic[],
): DuckDuckGoRelatedTopic[] {
  return topics.flatMap((topic) =>
    Array.isArray(topic.Topics)
      ? flattenRelatedTopics(topic.Topics)
      : [topic],
  );
}

/**
 * Parse the DuckDuckGo Instant Answer JSON payload into an optional answer
 * card plus a list of related-topic results. Pure and fixture-testable.
 */
export function parseDuckDuckGoInstantAnswer(payload: unknown): {
  answer: InstantAnswer | null;
  results: SearchResult[];
} {
  const data = (payload ?? {}) as {
    Heading?: unknown;
    AbstractText?: unknown;
    AbstractURL?: unknown;
    AbstractSource?: unknown;
    RelatedTopics?: unknown;
  };

  let answer: InstantAnswer | null = null;
  if (
    typeof data.Heading === "string" &&
    typeof data.AbstractText === "string" &&
    data.AbstractText.length > 0 &&
    typeof data.AbstractURL === "string" &&
    data.AbstractURL.length > 0
  ) {
    answer = {
      title: data.Heading,
      text: stripHtml(data.AbstractText),
      url: data.AbstractURL,
      source:
        typeof data.AbstractSource === "string"
          ? data.AbstractSource
          : "DuckDuckGo",
    };
  }

  const related = Array.isArray(data.RelatedTopics)
    ? flattenRelatedTopics(data.RelatedTopics as DuckDuckGoRelatedTopic[])
    : [];

  const results: SearchResult[] = related.flatMap((topic) => {
    if (typeof topic.FirstURL !== "string" || typeof topic.Text !== "string") {
      return [];
    }
    const text = stripHtml(topic.Text);
    if (!text) return [];
    const [firstSentence] = text.split(" - ");
    return [
      {
        title: firstSentence || text,
        url: topic.FirstURL,
        snippet: text,
        source: "duckduckgo" as const,
      },
    ];
  });

  return { answer, results };
}

/** Normalize the Wikipedia search API response into structured results. */
export function normalizeWikipediaResponse(payload: unknown): SearchResult[] {
  const search =
    (payload as { query?: { search?: unknown[] } })?.query?.search ?? [];
  if (!Array.isArray(search)) return [];

  return search.flatMap((item) => {
    const entry = item as { title?: unknown; snippet?: unknown };
    if (typeof entry.title !== "string") return [];
    const title = entry.title;
    const snippet =
      typeof entry.snippet === "string" ? stripHtml(entry.snippet) : "";
    const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(
      title.replace(/ /g, "_"),
    )}`;
    return [{ title, url, snippet, source: "wikipedia" as const }];
  });
}

/** Merge provider results, de-duplicating by URL while preserving order. */
export function mergeResults(
  groups: SearchResult[][],
  limit = MAX_RESULTS,
): SearchResult[] {
  const seen = new Set<string>();
  const merged: SearchResult[] = [];
  for (const group of groups) {
    for (const result of group) {
      const key = result.url.replace(/\/$/, "").toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(result);
      if (merged.length >= limit) return merged;
    }
  }
  return merged;
}

async function duckDuckGoSearch(
  query: string,
  signal?: AbortSignal,
): Promise<{ answer: InstantAnswer | null; results: SearchResult[] }> {
  const params = new URLSearchParams({
    q: query,
    format: "json",
    no_html: "1",
    no_redirect: "1",
    t: "web-search-demo",
  });
  const response = await fetch(`${DDG_ENDPOINT}?${params.toString()}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`DuckDuckGo responded with ${response.status}`);
  }
  return parseDuckDuckGoInstantAnswer(await response.json());
}

async function wikipediaSearch(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResult[]> {
  const params = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: query,
    srlimit: "10",
    format: "json",
    origin: "*",
  });
  const response = await fetch(`${WIKIPEDIA_ENDPOINT}?${params.toString()}`, {
    headers: { "User-Agent": USER_AGENT },
    signal,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Wikipedia responded with ${response.status}`);
  }
  return normalizeWikipediaResponse(await response.json());
}

/**
 * Run a web search across DuckDuckGo (instant answers + related topics) and
 * Wikipedia (article results) in parallel. Both providers are keyless. A
 * failure in either provider degrades gracefully rather than failing the query.
 */
export async function search(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { query: trimmed, answer: null, results: [], providers: [] };
  }

  const [ddg, wiki] = await Promise.allSettled([
    duckDuckGoSearch(trimmed, signal),
    wikipediaSearch(trimmed, signal),
  ]);

  const providers: SearchResult["source"][] = [];
  const ddgValue =
    ddg.status === "fulfilled"
      ? ddg.value
      : { answer: null, results: [] as SearchResult[] };
  const wikiResults = wiki.status === "fulfilled" ? wiki.value : [];

  if (ddg.status === "fulfilled" && (ddgValue.answer || ddgValue.results.length))
    providers.push("duckduckgo");
  if (wikiResults.length) providers.push("wikipedia");

  const results = mergeResults([wikiResults, ddgValue.results]);

  return { query: trimmed, answer: ddgValue.answer, results, providers };
}
