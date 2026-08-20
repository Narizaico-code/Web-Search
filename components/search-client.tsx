"use client";

import { useCallback, useRef, useState } from "react";
import type { SearchResponse } from "@/lib/search";

type Status = "idle" | "loading" | "done" | "error";

const SOURCE_LABELS: Record<string, string> = {
  duckduckgo: "DuckDuckGo",
  wikipedia: "Wikipedia",
};

export default function SearchClient() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [data, setData] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(async (raw: string) => {
    const q = raw.trim();
    if (!q) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("loading");
    setError(null);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? `Request failed (${res.status})`);
      }
      const json = (await res.json()) as SearchResponse;
      setData(json);
      setStatus("done");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }, []);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void runSearch(query);
  };

  return (
    <section className="flex flex-1 flex-col">
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          type="search"
          name="q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the web…"
          autoFocus
          aria-label="Search query"
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-900"
        />
        <button
          type="submit"
          disabled={status === "loading" || query.trim().length === 0}
          className="rounded-xl bg-sky-600 px-5 py-3 font-medium text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status === "loading" ? "Searching…" : "Search"}
        </button>
      </form>

      <div className="mt-8" aria-live="polite">
        {status === "error" && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}

        {status === "done" && data && (
          <>
            {data.answer && (
              <a
                href={data.answer.url}
                target="_blank"
                rel="noreferrer"
                className="mb-6 block rounded-2xl border border-sky-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-sky-900/60 dark:bg-slate-900"
              >
                <span className="text-xs font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
                  Instant answer · {data.answer.source}
                </span>
                <h2 className="mt-1 text-xl font-semibold">
                  {data.answer.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {data.answer.text}
                </p>
              </a>
            )}

            <p className="mb-4 text-xs uppercase tracking-wide text-slate-400">
              {data.results.length > 0
                ? `${data.results.length} results${
                    data.providers.length
                      ? ` · via ${data.providers
                          .map((p) => SOURCE_LABELS[p] ?? p)
                          .join(" + ")}`
                      : ""
                  }`
                : "No results found"}
            </p>

            <ol className="space-y-5">
              {data.results.map((result, index) => (
                <li key={`${result.url}-${index}`}>
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group block"
                  >
                    <span className="flex items-center gap-2">
                      <span className="truncate text-xs text-emerald-600 dark:text-emerald-400">
                        {result.url}
                      </span>
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {SOURCE_LABELS[result.source] ?? result.source}
                      </span>
                    </span>
                    <span className="block text-lg font-medium text-sky-700 underline-offset-2 group-hover:underline dark:text-sky-400">
                      {result.title}
                    </span>
                  </a>
                  {result.snippet && (
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {result.snippet}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}
