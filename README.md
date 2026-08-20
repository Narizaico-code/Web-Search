# Web Search

**Agent Skill** en JavaScript para [AI Edge Gallery](https://github.com/google-ai-edge/gallery), diseñada para funcionar con **Gemma 4**.

Este repositorio **es** la carpeta de la Skill. Cuando GitHub Pages esté publicado, en AI Edge Gallery debes importar **la URL de Pages de esta carpeta**, no la URL del repositorio de GitHub ni un enlace de `raw.githubusercontent.com`.

## Qué hace esta Skill

Da a Gemma una búsqueda web en vivo mediante la [Brave Search API](https://api.search.brave.com/). Gemma decide cuándo la búsqueda aporta valor. La Skill no sustituye al modelo.

Sirve para:

- Hechos actuales, versiones, changelogs y «qué pasó hoy»
- Verificación e investigación de fuentes
- Documentación oficial
- Conceptos de programación que el modelo no conoce con suficiente confianza (`middleware`, `async/await`, `WebAssembly`, `foreign key`, `useEffect`, `fetch()`, `event loop`, Node.js LTS, etc.)

**No** es una regla del tipo «busca absolutamente todo en Internet». Si Gemma ya puede responder con confianza usando conocimiento interno, no debe llamar a la herramienta.

## Arquitectura

```
Usuario
  → Gemma 4
  → Gemma decide si una búsqueda web aporta valor
  → AI Edge Gallery carga esta Skill (SKILL.md)
  → SKILL.md indica a Gemma que use run_js
  → Gallery ejecuta scripts/index.html en un WebView oculto
  → index.html recibe {query, ...} y el secret
  → JavaScript hace fetch() a Brave Search API
  → Los resultados se limpian y se devuelven como JSON
  → Gallery entrega el resultado a Gemma
  → Gemma responde al usuario
```

Esto sigue el modelo actual de JS Skills de AI Edge Gallery:

- Carpeta de Skill con `SKILL.md` + `scripts/index.html`
- `window['ai_edge_gallery_get_result'] = async (data, secret) => { ... }`
- Éxito: `{ "result": "<json string>" }`
- Error: `{ "error": "<mensaje seguro>" }`
- API keys con `metadata.require-secret`, nunca a través del prompt del modelo

La herramienta `run_js` de Gallery espera que `result` sea un **string**. Por eso esta Skill serializa el payload de búsqueda como JSON dentro de `result`.

## Estructura del repositorio

```text
Web-Search/
├── SKILL.md              # Frontmatter + instrucciones para Gemma
├── README.md
├── .nojekyll             # Impide que GitHub Pages convierta SKILL.md en HTML
├── .gitignore
├── scripts/
│   ├── index.html        # Punto de entrada de Gallery
│   └── brave-search.js   # Cliente de Brave Search
└── tests/
    ├── brave-search.test.js
    └── skill-structure.test.js
```

## Brave Search API

- Endpoint: `GET https://api.search.brave.com/res/v1/web/search`
- Cabecera de autenticación: `X-Subscription-Token`
- Parámetro de consulta: `q`
- Parámetros opcionales que usa esta Skill: `count`, `country`, `search_lang`, `freshness`, `text_decorations=false`, `extra_snippets` (consultas de programación)

Documentación: [Brave Web Search](https://api-dashboard.search.brave.com/app/documentation/web-search/query) y la [skill oficial de Brave](https://github.com/brave/brave-search-skills/blob/main/skills/web-search/SKILL.md).

Obtén una API key en [https://api.search.brave.com/](https://api.search.brave.com/).

El código nunca hardcodea la clave. Tampoco aparece en `SKILL.md`, en este README, en una URL, en logs ni en el JSON que vuelve a Gemma.

## Cómo funciona `require-secret`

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

### En la app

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

- Necesita una API key de Brave Search y red en el dispositivo.
- Devuelve snippets, no descarga páginas completas.
- No inventa resultados si Brave no devuelve ninguno.
- `count` está limitado a 20 por Brave.
- Gemma on-device solo ve el JSON compacto que devuelve el script.
- Brave Search **no** envía cabeceras CORS en `api.search.brave.com` (OPTIONS responde 405; GET no incluye `Access-Control-Allow-Origin`). Un `fetch()` desde el WebView puede fallar incluso con una key válida. Es una limitación de la API de Brave, no un header que falte en esta Skill. Si Gallery registra un error CORS o «Failed to fetch», consulta Troubleshooting.

## Seguridad

### Lo que hace esta Skill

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

Esta Skill no exfiltra el secret. No puede impedir que *otra* Skill remota lo haga mientras #949 siga abierto.

## Troubleshooting

| Síntoma | Qué revisar |
| --- | --- |
| Gallery no puede parsear `SKILL.md` | Abre `.../SKILL.md` en el navegador. Debes ver Markdown crudo que empieza por `---`. Si es HTML, falta `.nojekyll` o Pages está procesando Jekyll. |
| Falla «Load skill from URL» | Usa la URL de carpeta de Pages, no github.com ni raw.githubusercontent.com. Debe apuntar a la carpeta de la Skill. |
| No aparece el diálogo de secret | Confirma `require-secret: true` bajo `metadata:` en `SKILL.md`. Vuelve a añadir la Skill si cambiaste el frontmatter. |
| HTTP 401 / 403 / 422 token inválido | Regenera la key de Brave y edita el secret en Skill Manager. No la pegues en el chat. |
| HTTP 429 | Límite de ritmo. Espera y reintenta. |
| Timeout | Red débil, o Brave tardó más de 20 s. Reintenta. |
| Cero resultados | No inventes hits. Amplía o reformula `query`. |
| CORS / Failed to fetch | La API de Brave no es amigable con CORS en el navegador. Confirma permiso de red. Importar en local no evita CORS. No uses un proxy CORS público que reciba tu API key. |
| Gemma nunca llama a la Skill | La `description` del YAML es lo primero que ve Gemma. Mantén la Skill activada. Pide hechos actuales, docs o un concepto de programación poco seguro. |
| Gemma busca hasta lo trivial | El prompt de agente de Gallery carga Skills con facilidad. `SKILL.md` le dice que no llame a `run_js` cuando el conocimiento interno basta. |

## Pruebas de desarrollo

Desde la raíz del repositorio (Node.js 18+):

```bash
node --test tests/*.test.js
```

Las pruebas simulan `fetch`. No necesitan una API key de Brave y comprueban que el secret de prueba nunca aparece en el JSON devuelto.

## Referencias

- [AI Edge Gallery Agent Skills](https://github.com/google-ai-edge/gallery/blob/main/skills/README.md)
- [Brave Search API](https://api.search.brave.com/)
- [Brave search skills](https://github.com/brave/brave-search-skills)
- [Gallery issue #949](https://github.com/google-ai-edge/gallery/issues/949)
