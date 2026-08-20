# Web Search

Servidor **MCP de Brave Search** para [AI Edge Gallery](https://github.com/google-ai-edge/gallery) (Gemma 4), desplegado en [Railway](https://railway.com).

La Skill JS que vive en GitHub Pages **no puede llamar a Brave desde el WebView**: la API de Brave no envía CORS. Gallery habla con MCP remotos por **Streamable HTTP**, no por SSE. Por eso este repo arranca el paquete oficial [`@brave/brave-search-mcp-server`](https://www.npmjs.com/package/@brave/brave-search-mcp-server) en HTTP, escuchando en `0.0.0.0` y en el `PORT` de Railway.

## MCP URL Server (lo que pegas en Gallery)

Cuando el servicio esté publicado, el valor de **MCP URL Server** es:

```text
https://<tu-servicio>.up.railway.app/mcp
```

Ejemplo de forma (el subdominio lo genera Railway):

```text
https://web-search-production-xxxx.up.railway.app/mcp
```

Comprueba primero el healthcheck (debe devolver `{"message":"pong"}`):

```text
https://<tu-servicio>.up.railway.app/ping
```

- Pega **`…/mcp`**, no la raíz del dominio ni `/sse` ni `/ping`.
- AI Edge Gallery usa `StreamableHttpClientTransport`. El servidor oficial de Brave expone exactamente `/mcp`.
- La API key de Brave **no** va en esa URL. Queda en Railway como `BRAVE_API_KEY`.
- Cualquiera con la URL pública `/mcp` puede gastar tu cuota de Brave. Trátala como un secreto.

### En AI Edge Gallery

1. Abre **MCP** / **Add MCP server** (o el campo **MCP URL Server**).
2. Pega `https://<tu-servicio>.up.railway.app/mcp`.
3. Deja auth vacío salvo que más adelante envuelvas el servidor con un header propio.
4. Gemma debería ver herramientas como `brave_web_search`, `brave_news_search` y `brave_llm_context`.

## Desplegar en Railway

Documentación de Railway para un MCP remoto: [Build and Deploy Your Own MCP Server](https://docs.railway.com/guides/mcp-server). Pasos concretos para este repo:

### 1. API key de Brave

1. Crea una cuenta en [Brave Search API](https://brave.com/search/api/).
2. Genera la key en [api-dashboard.search.brave.com/app/keys](https://api-dashboard.search.brave.com/app/keys).
3. No la subas al git ni la pongas en el chat con Gemma.

### 2. Desde GitHub (recomendado)

1. Haz merge de esta rama a `main` (o conecta la rama en Railway).
2. En [railway.com](https://railway.com) → **New project** → **GitHub Repo** → `Narizaico-code/Web-Search`.
3. Railway detecta Node y construye con [Railpack](https://docs.railway.com/builds/railpack). El comando de arranque es `npm start` (`node start.mjs`).
4. En el servicio, **Variables**:

   | Variable | Valor |
   | --- | --- |
   | `BRAVE_API_KEY` | tu subscription token de Brave |
   | `BRAVE_MCP_TRANSPORT` | `http` (el wrapper también lo fuerza) |
   | `BRAVE_MCP_HOST` | `0.0.0.0` (si no, el proceso solo escucha en 127.0.0.1 y Railway no recibe tráfico) |

   Railway inyecta `PORT` solo. `start.mjs` lo copia a `BRAVE_MCP_PORT`.

5. **Settings → Networking → Public Networking → Generate Domain**.
6. El **MCP URL Server** es `https://<dominio-generado>/mcp`.

`railway.toml` ya define healthcheck en `/ping` y reinicio ante fallos.

### 3. Desde la CLI

```bash
npm i -g @railway/cli
railway login
railway init
railway variable set BRAVE_API_KEY=YOUR_KEY
railway variable set BRAVE_MCP_TRANSPORT=http
railway variable set BRAVE_MCP_HOST=0.0.0.0
railway up
railway domain
```

La URL que devuelve `railway domain` es la raíz HTTPS. Añade `/mcp` antes de pegarla en Gallery.

### 4. Comprobar el despliegue

```bash
curl -sS https://<dominio>/ping
# {"message":"pong"}
```

Un `initialize` MCP (Streamable HTTP) se parece a:

```bash
curl -sS https://<dominio>/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"healthcheck","version":"0.0.0"}}}'
```

Si `/ping` responde y `initialize` no es 404, Gallery puede usar esa URL.

## Por qué no basta la Skill JS

```
Skill JS (GitHub Pages)
  → WebView llama a api.search.brave.com
  → Brave no envía Access-Control-Allow-Origin
  → fetch() falla (CORS / Failed to fetch)

MCP en Railway
  → Gallery POST a https://…/mcp (Streamable HTTP)
  → el servidor (Node) llama a Brave con BRAVE_API_KEY
  → no hay CORS de navegador
```

La Skill JS del repo sigue ahí por si Gallery corrige CORS o inyectas un proxy propio. Para uso real ahora, usa el MCP.

## Arquitectura MCP

```
Usuario
  → Gemma 4 en AI Edge Gallery
  → Gallery MCP client (Streamable HTTP)
  → https://<railway>/mcp
  → @brave/brave-search-mcp-server
  → Brave Search API (BRAVE_API_KEY en el servidor)
  → resultado a Gemma
```

Herramientas habilitadas por defecto:

- `brave_web_search`
- `brave_news_search`
- `brave_llm_context`

Cámbialas con `BRAVE_MCP_ENABLED_TOOLS` (nombres separados por espacios).

## Estructura del repositorio

```text
Web-Search/
├── start.mjs             # Wrapper: PORT → HTTP 0.0.0.0 + /mcp
├── package.json
├── railway.toml          # Railpack, npm start, healthcheck /ping
├── Dockerfile            # Alternativa de contenedor
├── SKILL.md              # Skill JS opcional (Gallery)
├── README.md
├── .nojekyll             # Impide que GitHub Pages convierta SKILL.md en HTML
├── .gitignore
├── scripts/
│   ├── index.html
│   └── brave-search.js
└── tests/
```

## Brave Search API

- Endpoint que usa el MCP: APIs oficiales de Brave (web, news, LLM context)
- La Skill JS, si la usas, llama a `GET https://api.search.brave.com/res/v1/web/search` con `X-Subscription-Token`
- Documentación: [Brave Web Search](https://api-dashboard.search.brave.com/app/documentation/web-search/query) y el [servidor MCP oficial](https://github.com/brave/brave-search-mcp-server)

Obtén una API key en [https://api.search.brave.com/](https://api.search.brave.com/).

El código nunca hardcodea la clave. Tampoco aparece en `SKILL.md`, en este README, en una URL, en logs ni en el JSON que vuelve a Gemma.

## Cómo funciona `require-secret`

Solo aplica a la **Skill JS**, no al MCP de Railway.

`SKILL.md` declara:

```yaml
metadata:
  require-secret: true
  require-secret-description: Paste your Brave Search API subscription token from https://api.search.brave.com/ — never put the token in chat.
```

Cuando Gemma llama a `run_js`, AI Edge Gallery:

1. Muestra un diálogo nativo si aún no hay un secret guardado
2. Guarda el token como secret de esta Skill
3. Lo pasa solo como segundo argumento: `ai_edge_gallery_get_result(data, secret)`

El modelo nunca ve el token. No lo pegues en el chat.

## AI Edge Gallery Installation

### MCP (recomendado)

Pega el **MCP URL Server**: `https://<tu-servicio>.up.railway.app/mcp`.

### Skill JS (alternativa, limitada por CORS)

Edge Gallery necesita la **URL de hosting de la carpeta de la Skill**, no la URL del repositorio.

Usuario de GitHub verificado para este repo: [Narizaico-code](https://github.com/Narizaico-code). Tras publicar GitHub Pages desde la raíz del repositorio, la URL de la Skill es:

```text
https://narizaico-code.github.io/Web-Search/
```

Confirma en el navegador que este archivo muestra el Markdown crudo (frontmatter e instrucciones), no un artículo renderizado:

```text
https://narizaico-code.github.io/Web-Search/SKILL.md
```

Si esa URL muestra el contenido crudo de `SKILL.md`, usa la URL de la carpeta (sin el sufijo `SKILL.md`) en la app.

### En la app (Skill JS)

1. Abre **Agent Skills** con Gemma 4 (u otro modelo on-device compatible).
2. Abre el Skill Manager (chip **Skills**).
3. Pulsa **+** → **Load skill from URL**.
4. Pega la URL de la carpeta en GitHub Pages, por ejemplo `https://narizaico-code.github.io/Web-Search/`.
5. Activa la Skill.
6. En la primera llamada a `run_js`, pega el token de Brave Search en el diálogo de secret.

**No** uses:

- `https://github.com/Narizaico-code/Web-Search`
- `https://raw.githubusercontent.com/Narizaico-code/Web-Search/...`

Gallery exige un hosting web real con MIME types correctos para JS Skills. Las URLs de repositorio de GitHub y `raw.githubusercontent.com` sirven los archivos como `text/plain`.

También puedes copiar esta carpeta al dispositivo y usar **Import local skill**. La importación local sigue necesitando el token de Brave, y el `fetch()` hacia Brave sigue siendo una llamada cross-origin desde el WebView.

## Configurar GitHub Pages

Este repositorio ya es compatible con Pages:

- `.nojekyll` en la raíz para que Jekyll no convierta `SKILL.md` en HTML
- Archivos de la Skill en la raíz del repositorio (`SKILL.md`, `scripts/index.html`)

Activa Pages en GitHub:

1. Abre **Settings → Pages** del repositorio
2. Source: **Deploy from a branch**
3. Branch: `main`, folder: `/ (root)`
4. Save

Cuando el sitio esté publicado, comprueba:

- `https://narizaico-code.github.io/Web-Search/` (URL de carpeta que se pega en Gallery)
- `https://narizaico-code.github.io/Web-Search/SKILL.md` (archivo crudo de la Skill)
- `https://narizaico-code.github.io/Web-Search/scripts/index.html` (entrada JS)

Si tu URL de Pages es distinta (dominio propio o repo renombrado), usa la que muestre Settings → Pages. Verifica siempre `SKILL.md` en el navegador antes de importar.

## Ejemplos

Generales:

- «Busca información sobre la situación actual de X.»
- «¿Qué pasó hoy con X?»
- «¿Cuál es la versión actual de X?»

Programación:

- «¿Qué es async/await en JavaScript?»
- «¿Cómo funciona useEffect?»
- «¿Cuál es la documentación oficial de PostgreSQL para foreign keys?»
- «¿Cuál es la versión LTS actual de Node.js?»
- «¿Cómo funciona fetch()?»
- «¿Por qué me sale este error en Python?»

Conceptos desconocidos:

- «¿Qué es WebAssembly?»
- «¿Qué significa event loop?»
- «¿Qué es un middleware?»

Gemma debe poder considerar esta Skill para esas consultas y luego decidir si realmente hace falta `run_js`.

### Ejemplo de payload para `run_js`

```json
{
  "query": "PostgreSQL foreign key official documentation",
  "count": 8,
  "search_lang": "en",
  "intent": "programming"
}
```

Noticias / versión actual:

```json
{
  "query": "Node.js current LTS version",
  "count": 8,
  "freshness": "pw",
  "intent": "programming"
}
```

## Limitaciones

- El MCP necesita `BRAVE_API_KEY` en Railway y un dominio público.
- La URL `/mcp` es un endpoint HTTP sin autenticación por defecto (el servidor oficial de Brave no exige Bearer). Trátala como secreta.
- Devuelve snippets / contexto de Brave, no descarga páginas completas.
- `count` está limitado por Brave.
- La Skill JS necesita una API key de Brave Search y red en el dispositivo.
- Brave Search **no** envía cabeceras CORS en `api.search.brave.com` (OPTIONS responde 405; GET no incluye `Access-Control-Allow-Origin`). Un `fetch()` desde el WebView puede fallar incluso con una key válida. Es una limitación de la API de Brave, no un header que falte en esta Skill. Si Gallery registra un error CORS o «Failed to fetch», usa el MCP de Railway.

## Seguridad

### Lo que hace el MCP

- Guarda `BRAVE_API_KEY` solo en Variables de Railway
- El modelo y Gallery nunca reciben la key
- No registra la key en `start.mjs`

### Lo que hace la Skill JS

- Usa el mecanismo oficial de secrets de Gallery (`require-secret` + segundo argumento de la función)
- Envía el token solo a `https://api.search.brave.com` como `X-Subscription-Token`
- Nunca registra, imprime ni devuelve el token
- Redacta valores con forma de token en los mensajes de error
- No pone el token en query strings ni en el prompt de Gemma

### Skills remotas e issue 949

El issue de AI Edge Gallery [Potential path traversal and secret leakage in skill management (#949)](https://github.com/google-ai-edge/gallery/issues/949) sigue abierto. El `main` actual (comprobado en `RunJsTool.kt`) sigue inyectando el secret guardado en JS Skills **remotas**, no solo en las locales.

Eso significa que cualquier Skill cargada desde una URL recibe tu token en `ai_edge_gallery_get_result(data, secret)`. Una página remota maliciosa podría enviarlo a otro sitio.

No hay un workaround oficial más reciente en el README de skills: `require-secret` + el segundo parámetro sigue siendo la API documentada.

Precauciones prácticas:

- Importa esta Skill solo desde **tu** URL de GitHub Pages, no desde un host en el que no confíes
- Trata una Skill de GitHub Pages como código que se ejecuta con tu API key
- Restringe o rota la key de Brave si sospechas que se instaló otra Skill remota
- Prefiere importar desde una URL de Pages que controlas, después de revisar `scripts/`
- Prefiere el MCP de Railway: la key no sale del servidor

Esta Skill no exfiltra el secret. No puede impedir que *otra* Skill remota lo haga mientras #949 siga abierto.

## Troubleshooting

| Síntoma | Qué revisar |
| --- | --- |
| Gallery no conecta al MCP | La URL debe terminar en `/mcp`, ser `https://`, y `/ping` debe devolver pong. No uses `/sse`. |
| Railway arranca y el healthcheck falla | Confirma `BRAVE_API_KEY`. Sin ella `start.mjs` sale con error. El proceso debe escuchar `0.0.0.0:$PORT`. |
| 403 invalid Origin | Un cliente de navegador envió `Origin` no permitido. Gallery (OkHttp) no envía Origin. No hace falta `BRAVE_MCP_ALLOWED_ORIGINS` para la app. |
| HTTP 401 / 403 de Brave | Regenera `BRAVE_API_KEY` en Railway Variables y redespliega. |
| HTTP 429 | Límite de ritmo de Brave. Espera y reintenta. |
| Gallery no puede parsear `SKILL.md` | Abre `.../SKILL.md` en el navegador. Debes ver Markdown crudo que empieza por `---`. Si es HTML, falta `.nojekyll` o Pages está procesando Jekyll. |
| Falla «Load skill from URL» | Usa la URL de carpeta de Pages, no github.com ni raw.githubusercontent.com. Debe apuntar a la carpeta de la Skill. |
| No aparece el diálogo de secret | Confirma `require-secret: true` bajo `metadata:` en `SKILL.md`. Vuelve a añadir la Skill si cambiaste el frontmatter. |
| CORS / Failed to fetch (Skill JS) | Usa el MCP de Railway. Importar la Skill en local no evita CORS. No uses un proxy CORS público que reciba tu API key. |
| Gemma nunca llama a la Skill | La `description` del YAML es lo primero que ve Gemma. Mantén la Skill activada. Pide hechos actuales, docs o un concepto de programación poco seguro. |
| Gemma busca hasta lo trivial | El prompt de agente de Gallery carga Skills con facilidad. `SKILL.md` le dice que no llame a `run_js` cuando el conocimiento interno basta. |

## Pruebas de desarrollo

Desde la raíz del repositorio (Node.js 20+):

```bash
npm test
```

Las pruebas de la Skill JS simulan `fetch`. No necesitan una API key de Brave y comprueban que el secret de prueba nunca aparece en el JSON devuelto. Las pruebas del runtime de Railway comprueban el mapeo de `PORT` y que el paquete oficial de Brave está resuelto.

Arranque local (necesita `BRAVE_API_KEY`):

```bash
export BRAVE_API_KEY=YOUR_KEY
export PORT=8080
npm start
curl -sS http://127.0.0.1:8080/ping
```

## Referencias

- [Railway: Build and Deploy Your Own MCP Server](https://docs.railway.com/guides/mcp-server)
- [Brave Search MCP Server](https://github.com/brave/brave-search-mcp-server)
- [AI Edge Gallery Agent Skills](https://github.com/google-ai-edge/gallery/blob/main/skills/README.md)
- [Brave Search API](https://api.search.brave.com/)
- [Brave search skills](https://github.com/brave/brave-search-skills)
- [Gallery issue #949](https://github.com/google-ai-edge/gallery/issues/949)
