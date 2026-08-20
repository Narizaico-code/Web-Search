import { describe, expect, it } from "vitest";
import {
  mergeResults,
  normalizeWikipediaResponse,
  parseDuckDuckGoInstantAnswer,
  stripHtml,
  type SearchResult,
} from "./search";

describe("stripHtml", () => {
  it("removes tags and decodes entities", () => {
    expect(stripHtml("<b>Fast</b> &amp; <i>simple</i>")).toBe("Fast & simple");
  });

  it("collapses whitespace", () => {
    expect(stripHtml("a\n   b\t c")).toBe("a b c");
  });
});

describe("parseDuckDuckGoInstantAnswer", () => {
  const payload = {
    Heading: "OpenAI",
    AbstractText: "OpenAI is an AI research organization.",
    AbstractURL: "https://en.wikipedia.org/wiki/OpenAI",
    AbstractSource: "Wikipedia",
    RelatedTopics: [
      {
        FirstURL: "https://duckduckgo.com/c/AI",
        Text: "AI - Artificial intelligence topics",
      },
      {
        Name: "Group",
        Topics: [
          {
            FirstURL: "https://example.com/nested",
            Text: "Nested topic",
          },
        ],
      },
      { Text: "no url here" },
    ],
  };

  it("extracts the instant answer card", () => {
    const { answer } = parseDuckDuckGoInstantAnswer(payload);
    expect(answer).toEqual({
      title: "OpenAI",
      text: "OpenAI is an AI research organization.",
      url: "https://en.wikipedia.org/wiki/OpenAI",
      source: "Wikipedia",
    });
  });

  it("flattens nested related topics and drops entries without urls", () => {
    const { results } = parseDuckDuckGoInstantAnswer(payload);
    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({
      title: "AI",
      url: "https://duckduckgo.com/c/AI",
      snippet: "AI - Artificial intelligence topics",
      source: "duckduckgo",
    });
    expect(results[1].url).toBe("https://example.com/nested");
  });

  it("returns no answer when the abstract is empty", () => {
    const { answer, results } = parseDuckDuckGoInstantAnswer({
      Heading: "Thing",
      AbstractText: "",
      AbstractURL: "",
      RelatedTopics: [],
    });
    expect(answer).toBeNull();
    expect(results).toEqual([]);
  });

  it("tolerates malformed payloads", () => {
    expect(parseDuckDuckGoInstantAnswer(null)).toEqual({
      answer: null,
      results: [],
    });
  });
});

describe("normalizeWikipediaResponse", () => {
  it("maps the api payload to search results", () => {
    const payload = {
      query: {
        search: [
          {
            title: "Web search engine",
            snippet: "A <span>web</span> search engine.",
          },
          { title: "Search algorithm", snippet: "An algorithm." },
        ],
      },
    };
    const results = normalizeWikipediaResponse(payload);
    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({
      title: "Web search engine",
      url: "https://en.wikipedia.org/wiki/Web_search_engine",
      snippet: "A web search engine.",
      source: "wikipedia",
    });
  });

  it("tolerates malformed payloads", () => {
    expect(normalizeWikipediaResponse({})).toEqual([]);
    expect(normalizeWikipediaResponse(null)).toEqual([]);
  });
});

describe("mergeResults", () => {
  const make = (url: string, source: SearchResult["source"]): SearchResult => ({
    title: url,
    url,
    snippet: "",
    source,
  });

  it("de-duplicates by normalized url and preserves group order", () => {
    const merged = mergeResults([
      [make("https://a.com", "wikipedia"), make("https://b.com/", "wikipedia")],
      [make("https://b.com", "duckduckgo"), make("https://c.com", "duckduckgo")],
    ]);
    expect(merged.map((r) => r.url)).toEqual([
      "https://a.com",
      "https://b.com/",
      "https://c.com",
    ]);
  });

  it("respects the result limit", () => {
    const group = Array.from({ length: 30 }, (_, i) =>
      make(`https://site${i}.com`, "wikipedia"),
    );
    expect(mergeResults([group], 15)).toHaveLength(15);
  });
});
