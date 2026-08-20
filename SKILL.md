---
name: web-search
description: Use this skill when you need a live web search for updated facts, verification, sources, official documentation, or a technical/programming concept you do not know with enough confidence. That includes general questions and programming questions such as middleware, async/await, WebAssembly, foreign keys, useEffect, fetch(), event loop, Node.js LTS, or recent framework changes. Do not use it for every question if you can already answer confidently from internal knowledge. Do not search the entire internet by default; use it only when a search would add real value.
metadata:
  require-secret: true
  require-secret-description: Paste your Brave Search API subscription token from https://api.search.brave.com/ — never put the token in chat.
  homepage: https://github.com/Narizaico-code/Web-Search
---

# Web Search

Utiliza esta skill cuando necesites realizar una búsqueda web para obtener información actualizada, verificar información, investigar una fuente, encontrar documentación o investigar un concepto que no conozcas suficientemente. Esto incluye preguntas generales y preguntas de programación. No necesitas utilizarla para cada pregunta si ya puedes responder con suficiente confianza utilizando conocimiento interno.

Si el usuario pregunta por un concepto de programación que no conoces, no recuerdas con suficiente confianza o cuya información puede depender de una versión reciente, considera utilizar esta skill para investigarlo antes de responder.

Esta skill no sirve únicamente para búsquedas solicitadas explícitamente por el usuario. También puede utilizarse cuando Gemma necesite investigar un concepto que no conoce suficientemente, especialmente conceptos técnicos o de programación. Si ya conoces perfectamente un concepto básico, no es obligatorio hacer una búsqueda.

No busques absolutamente todo en Internet. Decide cuándo la búsqueda realmente aporta valor. Si esta skill se cargó pero no hace falta buscar, responde con conocimiento interno y no llames a `run_js`.

JavaScript skill for **AI Edge Gallery** and **Gemma 4**. It does not replace the model. Gemma decides when a live web search is useful; this skill only runs Brave Search and returns compact results.

## 1. Purpose

Obtain current web results (title, URL, snippet, source, date, position) through Brave Search so Gemma can answer with cited sources.

This skill is not a standalone chatbot. The flow is:

1. The user asks Gemma.
2. Gemma decides whether a web search adds value.
3. Gallery loads this skill and Gemma calls `run_js`.
4. `scripts/index.html` calls Brave Search.
5. Gallery returns the result to Gemma.
6. Gemma answers the user using those results.

## 2. When to use this skill

Use this skill when you need a web search to get updated information, verify information, investigate a source, find documentation, or research a concept you do not know well enough. This includes general questions and programming questions. You do not need to use it for every question if you can already answer with enough confidence using internal knowledge.

Typical cases:

- The user asks what happened today, this week, or recently.
- The user wants the current version, LTS, changelog, or recent API/framework change.
- The user asks you to search, verify, find sources, or look up documentation.
- You need a URL, official docs, or a primary source.
- A programming concept is version-dependent or you are not confident.

Examples that should be considered for this skill:

- "Busca información sobre la situación actual de X."
- "¿Qué pasó hoy con X?"
- "¿Cuál es la versión actual de X?"
- "¿Qué es async/await en JavaScript?"
- "¿Cómo funciona useEffect?"
- "¿Cuál es la documentación oficial de PostgreSQL para foreign keys?"
- "¿Cuál es la versión LTS actual de Node.js?"
- "¿Qué es WebAssembly?"
- "¿Qué significa event loop?"
- "¿Cómo funciona fetch()?"
- "¿Por qué me sale este error en Python?"
- "¿Qué cambió en React recientemente?"

## 3. When not to use this skill

Do not search the entire internet by default.

Skip `run_js` when:

- You can already answer a basic, stable concept confidently from internal knowledge.
- The user only wants reasoning, rewriting, math, or an explanation that does not need live sources.
- The question is a greeting or a task this skill cannot help with.

If this skill was loaded but a search is unnecessary, answer directly. Do not call `run_js`.

## 4. Unknown concepts

This skill is not only for searches the user explicitly requested. It can also be used when Gemma needs to research a concept it does not know well enough, especially technical or programming concepts.

If the user asks about a programming concept you do not know, do not remember with enough confidence, or whose information may depend on a recent version, consider using this skill to research it before answering.

Examples: "¿Qué es un middleware?", "¿Qué significa async/await?", "¿Qué es WebAssembly?", "¿Qué es una foreign key?", "¿Cómo funciona useEffect?"

If you already know a basic concept well, a search is not required.

## 5. How to call `run_js`

Call the `run_js` tool with these exact parameters:

- script name: `index.html`
- data: a JSON string with the schema in the next section

Do not put the Brave API key in `data`, in the user prompt, or in your reply. Gallery injects the secret into the script.

Do not call `run_intent` for this skill.

## 6. Input schema

`data` must be a JSON object encoded as a string:

```json
{
  "query": "string",
  "count": 10,
  "country": "optional",
  "search_lang": "optional",
  "freshness": "optional",
  "intent": "optional"
}
```

Fields:

- **query** (required, string): a search query, not the full chat message. 1–400 characters, at most 50 words. Include the language, framework, or product name. For docs, prefer phrasing like `PostgreSQL foreign key official documentation`.
- **count** (optional, integer): 1–20. Default 10. Use 6–10 to save context.
- **country** (optional, string): 2-letter country code or `ALL`.
- **search_lang** (optional, string): language code such as `en` or `es`. Match the query language.
- **freshness** (optional, string): `pd` (24h), `pw` (7d), `pm` (31d), `py` (365d), or `YYYY-MM-DDtoYYYY-MM-DD`. Set this for news, current versions, recent API/framework changes, and current events. Do not force it on stable concepts.
- **intent** (optional, string): `general`, `programming`, or `news`. Omit it if unsure; the script detects it.

Never include a secret, API key, or token in this JSON.

## 7. How to interpret results

Gallery returns JSON with either `result` or `error`.

On success, `result` is itself a JSON string with:

- `query`, `altered_query`, `intent`, `freshness`
- `result_count`, `requested_count`, `more_results_available`
- `note` (empty, or a warning about zero/few results)
- `results[]`: `position`, `title`, `url`, `description`, `source`, `date`, `official`

Rules:

- Use only returned results. Never invent titles, URLs, snippets, dates, or sources.
- If `result_count` is 0 or `note` says no results were found, say you could not verify it with search. You may still share internal knowledge, but label it as unverified.
- If results are few, say so. Do not pad with invented links.
- Prefer `official: true` sources, especially for programming.
- Cite URLs when you rely on a result.
- Distinguish clearly:
  - internal knowledge
  - information obtained from this search
  - information that could not be verified

On failure, the payload contains `error` (a safe string). Do not guess search hits. Explain that search failed. Never mention or echo the API key.

## 8. Programming search rules

This skill is also for programming questions (JavaScript, TypeScript, Python, Java, C, C++, C#, Rust, Go, PHP, SQL, HTML, CSS, React, Node.js, Next.js, Vue, Angular, APIs, REST, GraphQL, PostgreSQL, MySQL, MongoDB, Git, GitHub, Docker, Kubernetes, Linux, frameworks, SDKs, libraries, errors, compilers, architecture, algorithms, and data structures).

For programming queries:

- Put the language or framework in `query`.
- Prefer official documentation wording.
- Set `intent` to `programming` when obvious.
- Use `freshness` only when the question is about current versions, recent changes, or LTS.
- After results arrive, prefer official docs over random blogs.

## 9. Source priority

When programming results conflict, trust in this order:

1. Official documentation
2. Official repository
3. Official specification
4. Maintainer documentation
5. MDN
6. Language documentation
7. Framework documentation
8. Official GitHub org/repo

Then reputable references (Wikipedia, Stack Overflow for errors). Treat SEO blogs as weak evidence.

The script re-ranks likely official hosts, but you must still judge quality.

## 10. Verification

- If the user asked to verify a claim, say whether the results support, contradict, or do not cover it.
- If snippets are thin, say the search is incomplete rather than filling gaps with guesses.
- Do not download or invent full page contents. Use snippets only.

## 11. Uncertainty

- Never present a search miss as a confirmed fact.
- Never hide that you searched, or that search failed.
- If internal knowledge and search disagree, prefer the search for current facts and say so.
- If you skipped search because you were confident, you may say you answered from internal knowledge.

## Security

Do not request, print, or relay the Brave subscription token. Gallery stores it as a skill secret and passes it only to the script.
