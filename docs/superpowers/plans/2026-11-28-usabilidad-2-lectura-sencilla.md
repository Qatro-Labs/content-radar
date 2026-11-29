# Usabilidad · Etapa 2: lectura sencilla (B3) y una sola puerta (D1) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que cualquier dueño de negocio lea un tema en una frase que le dice qué hacer, con una idea de post, y decida qué publicar desde una sola página (Esta semana).

**Architecture:** El backend añade un campo opcional `post_idea` a `Opportunity`, que escribe el LLM en la misma llamada de `explain_opportunity` (prompt v3) y que Python filtra (longitud, cifras). El frontend calcula la frase de acción y la línea «Por qué ahora» con plantillas puras a partir de campos medidos (`src/lib/plainReading.ts`) y las muestra en la semana, el panel del Radar y el expediente. «Crear brief» deja de ser una entrada: la semana trae un buscador «¿Prefieres escribir de otro tema?» y el brief se prepara en un panel lateral sin salir de la página.

**Tech Stack:** FastAPI + Pydantic v2 + Anthropic SDK (backend) · Vue 3 `<script setup>` + TS + TanStack Vue Query + shadcn-vue (Reka UI) + Vitest (frontend).

**Spec:** `docs/superpowers/plans/2026-11-28-usabilidad-para-cualquier-negocio.md` §Etapa 2 (Task 4) y el lienzo de propuestas https://claude.ai/artifact/Lps55iks2YxC6k9M1U7Sxw (tableros B3 y D1, elegidos por Steven el 28/11).

## Global Constraints

- Regla 3 (CLAUDE.md §2): nunca inventar datos. La frase de acción y «Por qué ahora» salen solo de campos medidos; una cifra ausente no se escribe (ni como 0).
- Regla 4: el LLM redacta, no calcula. `post_idea` no lleva cifras que no estén en `<facts>` o en la evidencia: Python la descarta si las trae.
- Regla 6: el texto externo va delimitado; `post_idea` se pide en el mismo mensaje ya delimitado.
- `post_idea` es opcional (`str | None = None`): ejecuciones anteriores siguen validando. Es un **cambio de contrato aditivo**: avisar en el canal antes de mergear (CLAUDE.md §11). Autorizado por Melkin (28/11).
- `post_idea` pasa por `neutralBrandText` en el frontend, como `why_it_matters` (etapa 1).
- Etiquetas de recomendación de la etapa 1, sin cambios: «Publicar ya», «Darle tu enfoque», «Guardar para después», «Ya está muy contado».
- La idea se rotula siempre como sugerencia: «Idea de post · sugerida por IA». Sin `post_idea`, la caja no se muestra (no hay texto «no disponible» para una sugerencia).
- Español en la UI; inglés en el código. Objetivos táctiles ≥ 44 px. Nada de scroll horizontal a 375 px (DESIGN.md §6).
- No tocar `.impeccable/` ni los cambios de `fe/ui-audit-polish` del checkout principal.

## Review Focus

1. Tema `publish_now` con `lifecycle = unknown` (crecimiento no demostrado): la frase debe avisar que es pronto («aunque es pronto para saber si durará»), nunca afirmar que crece.
2. `post_idea` con una cifra que no está en los datos (p. ej. «El 70 % de las pymes…»): se descarta en Python y el tema queda sin idea.
3. `acceleration` ≤ 0 o tema en descenso (`isDescending`): «Por qué ahora» no dice «crece»; dice que el ritmo baja.
4. `latam_gap = null`: «Por qué ahora» no menciona Latinoamérica (ni «casi nadie lo cuenta» ni «ya se cuenta»).
5. `/create` con `?brief=` u `?opportunity=` (enlaces del calendario, expediente y briefs guardados) sigue abriendo el estudio; solo `/create` sin parámetros redirige a la semana.

---

### Task 1: `post_idea` en `explain_opportunity` (backend)

**Files:**
- Create: `backend/app/editorial/prompts/explain_opportunity.v3.md` (copia de v2 + regla 6)
- Modify: `backend/app/editorial/explanation.py` (`PROMPT_VERSION = 3`, `OpportunityExplanation.post_idea`)
- Modify: `backend/app/intelligence/explanation.py` (`compose_explanation`, `_with_notes`, nueva `checked_post_idea`)
- Modify: `backend/app/services/explanation.py` (`_apply`, `_apply_verified` pasan `post_idea`)
- Modify: `backend/app/schemas/opportunity.py` (`Opportunity.post_idea`)
- Modify: `data/fixtures/opportunities.json` (añadir `post_idea` a 2 temas, marcados como MOCK como el resto del fixture)
- Test: `backend/tests/test_explanation_compose.py` (o el archivo existente que prueba `compose_explanation`; buscar con `grep -rl compose_explanation backend/tests`)

**Interfaces:**
- Produces: `Opportunity.post_idea: str | None = Field(default=None, description="Idea de post sugerida por el LLM; None sin explicación o si no pasó las comprobaciones")` → OpenAPI → `components['schemas']['Opportunity']['post_idea']: string | null`.
- Produces: `checked_post_idea(text: str | None, *, numbers: Set[str]) -> str | None` en `app/intelligence/explanation.py`. Constante `MAX_POST_IDEA_CHARS = 110`.

- [ ] **Step 1: Write the failing tests**

```python
def test_post_idea_kept_when_short_and_without_new_numbers():
    assert checked_post_idea("  3 cosas que tu equipo espera  ", numbers={"3"}) == "3 cosas que tu equipo espera"

def test_post_idea_dropped_with_unobserved_number():
    assert checked_post_idea("El 70 % de las pymes ya usa agentes", numbers={"3"}) is None

def test_post_idea_dropped_when_too_long_or_empty():
    assert checked_post_idea("x" * 111, numbers=set()) is None
    assert checked_post_idea("   ", numbers=set()) is None
    assert checked_post_idea(None, numbers=set()) is None

def test_compose_sets_post_idea_only_with_published_claims():
    # con afirmaciones publicadas: post_idea pasa al Opportunity
    # sin afirmaciones publicadas (NO_VALID_CLAIM_NOTE): post_idea queda None
    ...
```

Para el último test, construir el `TopicResult` como ya lo hacen los tests existentes de `compose_explanation` y llamar `compose_explanation(result, published, [], numbers=..., notes=[], post_idea="Idea")`; afirmar `o.post_idea == "Idea"` y, con `published=[]`, `o.post_idea is None`.

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && uv run pytest tests -k "post_idea" -v`
Expected: FAIL (`checked_post_idea` no existe / `post_idea` inesperado).

- [ ] **Step 3: Implement**
  - `checked_post_idea`: colapsa espacios, `None` si vacía, si `len > MAX_POST_IDEA_CHARS` o si `not numbers_supported(text, numbers)`.
  - `compose_explanation(..., post_idea: str | None = None)`: con `published` no vacío, `_with_notes` también escribe `post_idea=checked_post_idea(post_idea, numbers=numbers)`. Sin afirmaciones publicadas no hay idea (la idea se apoya en la explicación verificada). `apply_explanation` acepta y reenvía `post_idea`.
  - `OpportunityExplanation.post_idea: str | None = None` (opcional para que la caché v2 siga validando; la versión de prompt nueva cambia la clave de todos modos).
  - `services/explanation.py`: `_apply` y `_apply_verified` pasan `ready.output.post_idea`.
  - Prompt v3 = v2 + regla:
    > 6. En `post_idea`, una sola frase de hasta 100 caracteres con el título o gancho de un post que un dueño de negocio podría publicar sobre este tema, en segunda persona o primera del plural, sin comillas. Respeta la recomendación de `<facts>`. Sin cifras salvo que aparezcan tal cual en `<facts>` o en la evidencia. Si no se te ocurre una idea apoyada en la evidencia, deja `post_idea` vacío.
  - `PROMPT_VERSION = 3`. `opportunity_facts` no cambia (su texto es clave de caché de los briefs).

- [ ] **Step 4: Run tests and checks**

Run: `cd backend && uv run pytest && uv run ruff check . && uv run ruff format --check . && uv run pyright app/intelligence/explanation.py app/editorial/explanation.py app/services/explanation.py app/schemas/opportunity.py`
Expected: todo en verde (incluido `tests/test_opportunity_fixture.py`).

- [ ] **Step 5: Commit**

```bash
git add backend/app backend/tests data/fixtures/opportunities.json
git commit -m "Add an LLM post idea to each explained topic"
```

---

### Task 2: frase de acción y «Por qué ahora» (`plainReading.ts`)

**Files:**
- Modify: `frontend/src/types/api.ts` (regenerar: `pnpm gen:api` con la API de la Task 1 en :8000)
- Modify: `frontend/src/lib/brandNeutral.ts` (`neutralizeOpportunity` también reescribe `post_idea`, null se mantiene)
- Create: `frontend/src/lib/plainReading.ts`
- Test: `frontend/src/lib/__tests__/plainReading.spec.ts`, ampliar `brandNeutral.spec.ts`

**Interfaces:**
- Consumes: `Opportunity.post_idea` (Task 1); `isDescending(o)` de `@/lib/lifecycle`; `countLabel` de `@/lib/weekView` (o donde viva).
- Produces:
  - `actionSentence(o: Opportunity): string`
  - `whyNowLine(o: Opportunity): string | null` — partes unidas con « · »; `null` si no queda ninguna.
  - `postIdea(o: Opportunity): string | null` — `o.post_idea` recortada, o `null`.

Tabla de `actionSentence` (primera regla que se cumple; copia exacta):

| Condición | Frase |
|---|---|
| `discard` | «Mejor elige otro tema: ya se ha contado mucho» |
| `wait_for_case` | «Guárdalo para después: todavía no hay un caso real ni datos suficientes» |
| `publish_now` y `lifecycle === 'unknown'` | «Publícalo esta semana, aunque es pronto para saber si durará» |
| `publish_now` y `latam_gap === false` | «Publícalo esta semana con tu propio enfoque: en Latinoamérica ya se cuenta» |
| `publish_now` | «Publícalo esta semana: está creciendo» |
| `find_angle` e `isDescending(o)` | «Dale tu enfoque: el tema empieza a bajar» |
| `find_angle` y `lifecycle === 'peaking'` | «Dale tu enfoque: ya está en su punto más alto» |
| `find_angle` y `latam_gap === false` | «Dale tu enfoque: en Latinoamérica ya se cuenta mucho» |
| `find_angle` | «Dale tu enfoque: interesa, pero encaja a medias con tu marca» |

Partes de `whyNowLine`, en este orden:
1. Ritmo: `acceleration > 0` y no `isDescending` → «crece {formatAcceleration} frente a los 3 días anteriores»; `isDescending` o `acceleration < 0` → «el ritmo baja»; `acceleration === 0` → nada.
2. «{n} fuente(s) distinta(s)» (`countLabel(source_count, 'fuente distinta', 'fuentes distintas')`), si `source_count > 0`.
3. `outlier_count > 0` → «1 pieza rinde 3× más que lo normal» / «{n} piezas rinden 3× más que lo normal».
4. `latam_gap === true` → «casi nadie lo cuenta en Latinoamérica»; `false` → «ya se cuenta en Latinoamérica»; `null` → nada.

- [ ] **Step 1: Write the failing tests** — un `it` por fila de la tabla (con un `makeOpportunity` del fixture o del helper que ya usan los specs de `lib/`), más:
  - `whyNowLine` con `acceleration: 0.8, source_count: 5, outlier_count: 0, latam_gap: true` → `'crece +80 % frente a los 3 días anteriores · 5 fuentes distintas · casi nadie lo cuenta en Latinoamérica'` (ajustar el formato de `+80 %` al que devuelva `formatAcceleration`).
  - Review Focus 3: tema descendente → empieza por «el ritmo baja» y no contiene «crece».
  - Review Focus 4: `latam_gap: null` → no contiene «Latinoamérica».
  - `whyNowLine` con todo a cero / `null` → `null`.
  - `postIdea` con `'  '` → `null`; `brandNeutral`: `post_idea: 'Lo que 30X enseña'` → `'Lo que tu marca enseña'`; `post_idea: null` → `null`.
  - Ampliar el test «no fixed UI text names 30X» de `plainLanguage.test.ts` con todas las frases de `actionSentence`.

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && pnpm vitest run src/lib/__tests__/plainReading.spec.ts src/lib/__tests__/brandNeutral.spec.ts`
Expected: FAIL (módulo no existe).

- [ ] **Step 3: Implement** `plainReading.ts` y el cambio de `neutralizeOpportunity`.

- [ ] **Step 4: Run tests**

Run: `cd frontend && pnpm vitest run && pnpm lint && pnpm type-check`
Expected: verde.

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "Read each topic as an action sentence with its measured why-now"
```

---

### Task 3: lectura B3 en la semana, el panel del Radar y el expediente

**Files:**
- Create: `frontend/src/components/opportunities/PostIdeaBox.vue` (caja lima `bg-accelerating`/`text-accelerating-foreground` o los tokens equivalentes de DESIGN.md; rótulo «Idea de post · sugerida por IA», la idea, y un slot para la acción)
- Modify: `frontend/src/components/week/WeekTopicCard.vue`
- Modify: `frontend/src/components/radar/OpportunityPreview.vue`
- Modify: `frontend/src/components/dossier/DossierHeader.vue`
- Test: `frontend/src/components/week/__tests__/WeekTopicCard.spec.ts`, `.../radar/__tests__/OpportunityPreview.spec.ts`, `.../dossier/__tests__/DossierHeader.spec.ts` (crear los que no existan)

**Interfaces:**
- Consumes: `actionSentence`, `whyNowLine`, `postIdea` (Task 2).
- Produces: `PostIdeaBox` con prop `idea: string` y slot por defecto (el botón).

Disposición (tablero B3):
- **WeekTopicCard:** el `h2` pasa a ser `actionSentence` (font-display, 22–26 px); debajo el tema como enlace al expediente (17 px, semibold); luego `whyNowLine` (15 px, `text-ink-read`) en lugar de `why_it_matters` y de `topicFigures`. Con `postIdea`, `PostIdeaBox` debajo. Los chips de recomendación y etapa se mantienen encima. Los botones de calendario y evidencia no cambian (el botón «Preparar brief» llega en la Task 4).
- **OpportunityPreview:** bajo los chips, `actionSentence` (17 px, semibold) en lugar de `reason`; `whyNowLine` sustituye al `why_it_matters` recortado; `PostIdeaBox` compacta si hay idea; los tres mosaicos y los botones se quedan.
- **DossierHeader:** tras el `h1`, `actionSentence` (17 px) en lugar de `reason`; `recommendationReasonText` pasa a una línea secundaria (`text-label`, 15 px) para quien quiera el motivo exacto; `PostIdeaBox` si hay idea. `why_it_matters` sigue en su sección del expediente.

- [ ] **Step 1: Write the failing tests** — para cada componente, con un tema `publish_now`/`unknown` con `post_idea: 'Idea de prueba'`:
  - aparece «Publícalo esta semana, aunque es pronto para saber si durará»;
  - aparece «Idea de post · sugerida por IA» y «Idea de prueba»;
  - con `post_idea: null` no aparece «Idea de post»;
  - WeekTopicCard: no aparece el texto de `why_it_matters`.

- [ ] **Step 2: Run to verify they fail** — `pnpm vitest run src/components` → FAIL en los nuevos casos.

- [ ] **Step 3: Implement** los tres componentes y `PostIdeaBox`.

- [ ] **Step 4: Verify** — `pnpm vitest run && pnpm lint && pnpm type-check`; luego en el navegador (Vite :5173 contra la API :8000) revisar `/semana`, el panel del Radar y un expediente a 1440 px y a 375 px: sin desbordes, la frase no se corta a media palabra con guion, la caja de idea no empuja los botones fuera de la tarjeta.

- [ ] **Step 5: Commit**

```bash
git add frontend/src
git commit -m "Lead every topic with what to do and a post idea"
```

---

### Task 4: una sola puerta (D1): «otro tema» y panel de brief en la semana

**Files:**
- Add: `frontend/src/components/ui/sheet/*` (`pnpm dlx shadcn-vue@latest add sheet`; si el CLI no está disponible, construirlo sobre `DialogRoot`/`DialogContent` de Reka como los demás de `components/ui`)
- Create: `frontend/src/components/week/OtherTopicSearch.vue` (buscador + hasta 5 resultados de `useOpportunities()`, excluidos los temas de la semana)
- Create: `frontend/src/components/editorial/BriefSheet.vue` (panel lateral: tema, chip, `actionSentence`, `BriefComposer`, y al generar `BriefGenerating` → `BriefResult` o `BriefErrorCard`)
- Create: `frontend/src/lib/otherTopics.ts` (`otherTopics(items, excludeIds, text, limit = 5)`)
- Modify: `frontend/src/views/WeekView.vue` (añade `OtherTopicSearch` tras las tarjetas y monta un `BriefSheet` controlado por `?brief_topic=<id>` en la URL)
- Modify: `frontend/src/components/week/WeekTopicCard.vue` (botón primario «Preparar brief» → `?brief_topic=`; «+ Calendario» pasa a secundario si no hay entrada)
- Modify: `frontend/src/lib/navigation.ts` (quitar la entrada `RouteName.Create` de `NAV_SHORTCUTS`; el import `Plus` sobra)
- Modify: `frontend/src/router/index.ts` (`/create` sin `brief`, `opportunity` ni `parent` en la query → `redirect` a `RouteName.Week`)
- Modify: `frontend/src/components/radar/OpportunityPreview.vue` y `frontend/src/components/dossier/DossierActions.vue` («Generar brief» → `{ name: RouteName.Week, query: { brief_topic: id } }`)
- Modify: `frontend/src/lib/helpText.ts` (quitar `navCreate` si queda sin uso; ayuda nueva `otherTopic`)
- Modify: `DESIGN.md` §9 (bullet «**Lectura sencilla y una sola puerta** (28/11): B3 + D1…» con lo que cambia)
- Test: `frontend/src/lib/__tests__/otherTopics.spec.ts`, `frontend/src/router/__tests__/createRedirect.spec.ts` (o el spec de rutas existente), `frontend/src/components/week/__tests__/OtherTopicSearch.spec.ts`, `frontend/src/components/editorial/__tests__/BriefSheet.spec.ts`, ajustar `navigation.spec.ts`/`AppHeader.spec.ts`

**Interfaces:**
- Consumes: `actionSentence` (Task 2); `useBrief`, `BriefComposer`, `BriefGenerating`, `BriefResult`, `BriefErrorCard`, `DEFAULT_BRIEF_OPTIONS` (existentes).
- Produces: `WEEK_BRIEF_PARAM = 'brief_topic'` exportado desde `src/lib/otherTopics.ts`; `otherTopics(items: readonly Opportunity[], excludeIds: ReadonlySet<string>, text: string, limit?: number): Opportunity[]` — filtra por `topic` sin distinguir mayúsculas ni tildes (reutilizar el normalizador de `buildTopicList` si existe), en el orden del ranking.

Decisiones:
- Las opciones del brief viven en el estado del `BriefSheet`, no en la URL (la URL solo lleva qué tema está abierto): cerrar el panel quita `brief_topic` con `router.replace`.
- Al generar, el brief se guarda como hoy (el endpoint ya lo hace). `BriefResult` se muestra dentro del panel con un enlace «Abrir en Briefs» a `{ name: RouteName.Create, query: { brief: id } }`. Si `BriefResult` depende de la ruta (`useRoute`) y no se puede montar dentro del panel sin reescribirlo, el implementador lo registra como ruling y el botón del panel navega a `/create?opportunity=…&platform=…&goal=…&format=…` (el estudio genera solo con un enlace completo).
- «Briefs» sigue siendo una vista propia; «Crear brief» desaparece de la cabecera. La paleta de búsqueda (`searchPalette.ts`) sigue abriendo `/create?opportunity=` desde la ruta Create, que ahora solo se alcanza con parámetros.

- [ ] **Step 1: Write the failing tests**
  - `otherTopics`: excluye ids de la semana; `'ciber'` encuentra «Riesgos de ciberseguridad…»; `'CIBERSEGURIDAD'` y `'ciberseguridád'` también; máximo 5; texto vacío → los 5 primeros del ranking no excluidos.
  - Router (Review Focus 5): `/create` → `RouteName.Week`; `/create?brief=3`, `/create?opportunity=opp_1`, `/create?parent=2&opportunity=opp_1` → `RouteName.Create`.
  - `NAV_SHORTCUTS` no contiene `RouteName.Create`.
  - `OtherTopicSearch`: escribir «ciber» muestra el tema; pulsar su «Preparar brief» llama `router.push` con `query.brief_topic`.
  - `BriefSheet`: con `opportunityId` muestra el tema y el compositor; «Preparar brief» llama la mutación con `{ opportunity_id, ...DEFAULT_BRIEF_OPTIONS }`; Escape/cerrar emite `close`.

- [ ] **Step 2: Run to verify they fail** — `pnpm vitest run` → FAIL en los nuevos.

- [ ] **Step 3: Implement** en este orden: `otherTopics.ts` → sheet UI → `BriefSheet` → `OtherTopicSearch` → `WeekView` → botones de tarjeta, panel y expediente → navegación y router → `helpText` → `DESIGN.md`.

- [ ] **Step 4: Verify**
  - `pnpm vitest run && pnpm lint && pnpm type-check` en verde.
  - En el navegador: desde `/semana`, «Preparar brief» de una tarjeta abre el panel, genera y muestra el brief sin cambiar de página; buscar «ciber» y abrir su panel; recargar con `?brief_topic=` reabre el panel; Escape lo cierra y limpia la URL; `/create` lleva a la semana; un brief guardado del calendario sigue abriéndose en `/create?brief=`. A 375 px el panel ocupa todo el ancho y el foco vuelve al botón al cerrar.

- [ ] **Step 5: Commit**

```bash
git add frontend/src DESIGN.md
git commit -m "Make the week the single door to write a brief"
```

---

### Task 5: nueva ejecución de `analyze` y aviso de contrato

**Files:** ninguno de código. Ledger y canal.

- [ ] **Step 1:** Con la Task 1 en la rama, `cd backend && uv run python -m app.jobs.analyze` contra la DB local. Expected: termina sin errores; en `ExplainStats` todos los temas con fit salen como `explained` (no `cached`) porque cambió la versión de prompt.
- [ ] **Step 2:** Comprobar en `GET /api/v1/opportunities` que al menos la mitad de los temas con `why_it_matters` del LLM traen `post_idea` no nulo, y leer 5 a mano: ninguna con cifras inventadas ni con «30X». Si menos de la mitad la traen, anotar el ruling y revisar la regla 6 del prompt.
- [ ] **Step 3:** Si la demo usa `DEMO_RUN_ID`, apuntar en el ledger el id de la nueva ejecución para que Steven decida si la fija (no cambiar Railway desde aquí).
- [ ] **Step 4:** Redactar el aviso de contrato para el canal (lo envía Steven): `Opportunity.post_idea: string | null` nuevo, opcional; ejecuciones anteriores lo traen `null`; prompt `explain_opportunity` v3.

---

## Fuera de este plan

- Rad y los briefs que aún dicen «30X» (etapa 4, F).
- Primer uso guiado (etapa 3, E): 3 propuestas aparte.
- Los minors aplazados de la etapa 1 (columna de tema a 640–716 px, comentario de `RankingRow`, «Tu marca» con mayúscula en `axisFit`, fixture «pilares tu marca»).
