import SearchClient from "@/components/search-client";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-10 sm:py-16">
      <header className="mb-8 text-center">
        <h1 className="bg-gradient-to-r from-sky-500 to-indigo-500 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
          Web Search
        </h1>
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
          Instant answers from DuckDuckGo plus article results from Wikipedia.
          No API key required.
        </p>
      </header>
      <SearchClient />
    </main>
  );
}
