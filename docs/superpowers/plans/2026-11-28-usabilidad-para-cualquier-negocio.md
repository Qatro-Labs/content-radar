# Usabilidad para cualquier negocio: plan por etapas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** que la app sirva a cualquier persona que quiera crear contenido (un dueño de negocio, una empresa de software, un equipo de marketing): que sepa de qué hablar, por qué ahora y cómo decirlo, sin jerga ni referencias a 30X.

**Architecture:** cuatro etapas, cada una desplegable por sí sola.
- **Etapa 1** (A + C, solo textos, antes de la demo del lunes 30/11): está detallada aquí y se ejecuta tal cual.
- **Etapas 2 y 3** (B, D y E: cambios de UI): empiezan con 3 propuestas de diseño. Su plan detallado se escribe cuando Steven elija una.
- **Etapa 4** (F, radar por sector): es el spec `radar-configurable`, que tendrá sus propios planes.

**Tech Stack:** Vue 3 + TypeScript (`<script setup>`), Vitest + Testing Library, FastAPI + pytest (etapa 4).

**Spec:**
- Etapas 1 a 3: la revisión de usabilidad del 28/11, resumida en §0.
- Etapas 3b y 4: `docs/superpowers/specs/2026-11-26-radar-configurable-design.md`, en estado «borrador para aprobar».

## 0. Origen: revisión del 28/11

Revisión de la app recorrida como alguien nuevo. Steven pidió implementar todo por etapas.

| # | Cambio | Problema que resuelve |
|---|---|---|
| A | Quitar «30X» de la UI y hablar de «tu marca» o «tu audiencia» | Quien no es 30X no se ve reflejado: «Encaje con 30X», «Crece, pero no es para 30X», «la audiencia de 30X» en los textos |
| C | Recomendaciones como acción | «Buscar ángulo» y «Esperar un caso real» no dicen qué hacer |
| B | Modo de lectura sencillo: «De qué hablar · Por qué ahora · Idea de post», con las cifras técnicas solo en el expediente | Jerga (aceleración, estimado, 3×, vistas/h); el texto de «Por qué importa» tiene ~200 palabras; «Publicar ya» aparece junto a «Sin tendencia clara» |
| D | Una sola puerta para «qué publico» | «Esta semana» y «Crear brief» muestran casi lo mismo |
| E | Primer uso guiado | Nada dice por dónde empezar, y sin sesión media app está vacía |
| F | Radar por sector de cada marca | Hoy solo vigila temas de IA para la audiencia de 30X |

**Fuera de este plan** (se anotan para no perderlos):
- el destello diagonal del radar mientras carga (bug aparte, rama corta `fe/…`);
- evidencia ruidosa como «Ask HN: Who Is Hiring?» (es del motor, de Melkin);
- las respuestas de Rad siguen nombrando a 30X (prompt del agente: va con la etapa 4).

## Global Constraints

- **UI/UX:** «para cualquier cambio en la UI/UX primero debes mostrarme al menos 3 propuestas de design». La etapa 1 solo cambia textos; las etapas 2 y 3 empiezan por las propuestas.
- **Merge:** «Claude nunca mergea: abre el PR y la persona decide».
- **Secretos:** nunca en código, planes ni commits.
- **No tocar** los cambios de `fe/ui-audit-polish` del checkout principal. No commitear `.impeccable/`.
- **Idioma y estilo:** español en la UI e inglés en el código. Frase corta y concreta (DESIGN.md §9). El test `plainLanguage` prohíbe `outlier|momentum|LATAM|Emergente|Saturado|En pico|independientes` en los textos visibles.
- **Regla 3 de CLAUDE.md** (nunca inventar datos): cambiar palabras sí, cambiar cifras o conclusiones no.
- **Sin cambio de contrato** en las etapas 1 y 2 salvo aviso previo en el canal (CLAUDE.md §11).
- **El nombre del producto («30X Signal», en la cabecera y el login) no se toca:** renombrar es decisión de negocio (pregunta abierta 1).
- **Commits:** terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Textos que llegan del servidor de una ejecución congelada** (`DEMO_RUN_ID`): siguen diciendo «30X» y «LATAM» aunque cambie el backend. La neutralización debe aplicarse al leerlos (Task 1).
2. **Neutralizar no debe romper frases ni cifras:** «el 30 de 30X», «≥ 60» o «70 %» quedan iguales. Solo cambian las menciones de marca (test en Task 1).
3. **Los prefijos de los motivos** («Publicar:», «Buscar ángulo:», «Esperar:») siguen llegando del backend con la etiqueta vieja. `recommendationReasonText` los tiene que seguir quitando después de renombrar las etiquetas (test en Task 3).
4. **Filtros en la URL:** `?recommendation=find_angle` sigue funcionando. Solo cambia la etiqueta, no el valor (test en Task 3).
5. **El brief y el calendario** muestran la recomendación del tema. Esas vistas no deben mostrar etiquetas viejas (lo cubre la suite completa en Task 3).

---

## Etapa 1 · Textos (A + C) — antes del lunes 30/11

Rama: `fe/usabilidad-1`, desde `feat/content-tool-3`. Mejora los pasos «abrir el Radar» y «entender por qué importa» del recorrido de demo: quien no es 30X entiende qué hacer con cada tema.

### Task 1: Neutralizar la marca en los textos que vienen del servidor

**Files:**
- Create: `frontend/src/lib/brandNeutral.ts`
- Create: `frontend/src/lib/__tests__/brandNeutral.spec.ts`
- Modify: `frontend/src/api/opportunities.ts`: aplicarlo en `fetchOpportunities` y `fetchOpportunity`, y también a los datos de fixture
- Modify: `frontend/src/api/week.ts`: aplicarlo a las `picks` de la semana

**Interfaces:**
- Produces:
  - `neutralBrandText(text: string): string`
  - `neutralizeOpportunity<T extends Opportunity>(o: T): T`, que aplica `neutralBrandText` a `why_it_matters`, `recommendation_reason`, `lifecycle_reason`, cada elemento de `limitations` y la `justification` de cada criterio de encaje, si el contrato los trae.

- [ ] **Step 1: Write the failing test**

```ts
it.each([
  ['encaje alto con la audiencia de 30X (≥ 60).', 'encaje alto con tu audiencia (≥ 60).'],
  ['el encaje con la audiencia de 30X es alto', 'el encaje con tu audiencia es alto'],
  ['encaja con los pilares de 30X', 'encaja con los temas de tu marca'],
  ['según el perfil de 30X', 'según el perfil de tu marca'],
  ['aún no se cubre en LATAM', 'aún no se cubre en Latinoamérica'],
  ['un directivo de 30X', 'un directivo de tu marca'],
  ['sin cambios: 70 % de negocio, 3×', 'sin cambios: 70 % de negocio, 3×'],
])('neutralBrandText(%j)', (input, expected) => {
  expect(neutralBrandText(input)).toBe(expected)
})

it('neutralizeOpportunity rewrites every server-written text field and nothing else', () => {
  const o = neutralizeOpportunity(opportunityFixture({
    why_it_matters: 'Importa a la audiencia de 30X.',
    limitations: ['Poca evidencia en LATAM.'],
  }))
  expect(o.why_it_matters).toBe('Importa a tu audiencia.')
  expect(o.limitations).toEqual(['Poca evidencia en Latinoamérica.'])
  expect(o.opportunity_score).toBe(opportunityFixture().opportunity_score)
})
```

Construye `opportunityFixture` a partir de `data/fixtures/opportunities.json`, como ya hacen otros specs.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && pnpm vitest run src/lib/__tests__/brandNeutral.spec.ts`
Expected: FAIL, «Failed to resolve import "@/lib/brandNeutral"».

- [ ] **Step 3: Implement `brandNeutral.ts`**

Usa una lista ordenada de reemplazos literales: las frases más largas primero y `30X` suelto al final («de 30X» → «de tu marca»). Así se evita «la tu audiencia». `LATAM` (palabra completa) pasa a «Latinoamérica». Debe devolver un objeto nuevo, sin mutar el original. Añade un comentario breve: la ejecución servida está congelada, así que esto vive en el front hasta la etapa 4.

- [ ] **Step 4: Apply at the API boundary and run the suite**

Run: `cd frontend && pnpm vitest run && pnpm lint && pnpm type-check`
Expected: todo en verde. Si un spec existente esperaba «30X» en un texto del servidor, actualízalo al texto neutralizado; no es una regresión.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/brandNeutral.ts frontend/src/lib/__tests__/brandNeutral.spec.ts frontend/src/api/opportunities.ts frontend/src/api/week.ts
git commit -m "Speak of your audience, not 30X's, in server-written topic texts"
```

### Task 2: Quitar «30X» de los textos fijos de la UI

**Files:**
- Modify: `frontend/src/lib/helpText.ts`, líneas 10, 41, 43, 49, 53–57, 71, 75, 97 y 134
- Modify: `frontend/src/lib/dossierView.ts`, líneas 116 y 172
- Modify: `frontend/src/components/radar/OpportunityRadar.vue`, líneas 181, 204 y 207
- Modify: `frontend/src/components/dossier/FitSection.vue`, líneas 34–41
- Modify: `frontend/src/components/dossier/DossierSummary.vue`, líneas 50–51
- Modify: `DESIGN.md`: sustituir «Encaje con 30X» por «Encaje con tu marca» donde aparezca como texto de UI
- Test: `frontend/src/lib/__tests__/plainLanguage.test.ts`

**Textos exactos:**

| Antes | Después |
|---|---|
| Encaje con 30X | Encaje con tu marca |
| Crece, pero no es para 30X | Crece, pero no es para tu marca |
| Es para 30X, pero no crece | Es para tu marca, pero no crece |
| Encaje con los pilares de 30X | Encaje con tus temas |
| la audiencia de 30X | tu audiencia |
| «…si el tema sirve a ejecutivos y equipos de Latinoamérica» (helpText:53) | «…si el tema le sirve a tu cliente, según el perfil de Tu marca» |

`OpportunityRadar` y `FitSection` reciben las etiquetas de `helpText` o `dossierView` cuando ya existen ahí; no repitas cadenas.

- [ ] **Step 1: Write the failing test** en `plainLanguage.test.ts`

```ts
it('no fixed UI text names 30X', () => {
  const visible = [
    ...Object.values(RECOMMENDATION_HELP), ...Object.values(HELP),
    ...Object.values(SCORE_COMPONENT_HELP), ...Object.values(FIT_CRITERION_LABEL),
    ...Object.values(SCORE_LABEL),
  ].join(' ')
  expect(visible).not.toMatch(/30X/)
})
```

Usa los nombres reales de los mapas exportados de `dossierView.ts` (líneas 116 y 172); si alguno no se exporta, expórtalo.

- [ ] **Step 2: Run it to verify it fails**

Run: `cd frontend && pnpm vitest run src/lib/__tests__/plainLanguage.test.ts`
Expected: FAIL, porque el texto contiene «30X».

- [ ] **Step 3: Change the texts** de la tabla en los archivos listados.

- [ ] **Step 4: Run the suite and grep**

Run: `cd frontend && pnpm vitest run && pnpm lint && pnpm type-check && grep -rn "30X" src --include='*.vue' --include='*.ts' | grep -v __tests__ | grep -v types/api.ts`
Expected: suite en verde. El grep solo lista «30X Signal» (`AppHeader.vue`, `LoginView.vue`) y el comentario de `briefView.ts:89`.

- [ ] **Step 5: Commit**

```bash
git commit -am "Name the user's brand instead of 30X across the interface"
```

### Task 3: Recomendaciones que dicen qué hacer

**Files:**
- Modify: `frontend/src/lib/opportunityFormat.ts:144-149` (`RECOMMENDATION_LABEL`)
- Modify: `frontend/src/lib/helpText.ts:8-15` (`RECOMMENDATION_HELP`)
- Modify: `DESIGN.md` §9 «Etiquetas fijas» y las menciones de §2 (línea 84), §5 (línea 133) y del CSS (línea 551)
- Test: `frontend/src/lib/__tests__/plainLanguage.test.ts`, `frontend/src/lib/__tests__/opportunityFormat.spec.ts` y `frontend/src/components/editorial/__tests__/BriefComposer.spec.ts:116`

**Etiquetas** (propuesta recomendada; Steven la confirma al revisar el plan, pregunta abierta 2):

| Valor | Antes | Después | Ayuda (tooltip) |
|---|---|---|---|
| `publish_now` | Publicar ya | Publicar ya | Le sirve a tu audiencia y conviene publicarlo esta semana. Si el crecimiento aún no está demostrado, lo dice su motivo. |
| `find_angle` | Buscar ángulo | Darle tu enfoque | Interesa, pero ya hay quien lo cuenta o encaja a medias. Publícalo con un ejemplo o una opinión de tu negocio. |
| `wait_for_case` | Esperar un caso real | Guardar para después | Todavía no hay un caso real ni datos suficientes. Guárdalo y revísalo la próxima semana. |
| `discard` | Descartar | Ya está muy contado | Ya se ha contado mucho: mejor elige otro tema. |

- [ ] **Step 1: Write the failing tests**

En `plainLanguage.test.ts`, sustituye la aserción de `wait_for_case` por:

```ts
expect(RECOMMENDATION_LABEL).toEqual({
  publish_now: 'Publicar ya',
  find_angle: 'Darle tu enfoque',
  wait_for_case: 'Guardar para después',
  discard: 'Ya está muy contado',
})
```

En `opportunityFormat.spec.ts`, añade un caso que confirme que los prefijos viejos del backend se siguen quitando: `{ recommendation: 'find_angle', reason: 'Buscar ángulo: el tema está en su pico.', expected: 'El tema está en su pico.' }`. Debe pasar ya y seguir pasando.

En `useRadarQuery.spec.ts` ya hay un test de `?recommendation=publish_now`. Añade otro igual con `find_angle` para fijar que la URL usa el valor y no la etiqueta.

- [ ] **Step 2: Run to verify the label test fails**

Run: `cd frontend && pnpm vitest run src/lib/__tests__/plainLanguage.test.ts`
Expected: FAIL, porque recibe «Buscar ángulo».

- [ ] **Step 3: Change `RECOMMENDATION_LABEL` and `RECOMMENDATION_HELP`** con los textos de la tabla. Actualiza `BriefComposer.spec.ts:116` a «Guardar para después». `RESTATED_LABEL` no cambia: describe los prefijos del backend, no las etiquetas.

- [ ] **Step 4: Run the suite and look at it**

Run: `cd frontend && pnpm vitest run && pnpm lint && pnpm type-check`
Expected: en verde.

Después, en el navegador, comprueba que los chips nuevos caben sin cortarse en `/` (Ranking), `/semana`, `/crear` y un expediente.

- [ ] **Step 5: Update DESIGN.md and commit**

```bash
git add DESIGN.md frontend/src
git commit -m "Turn recommendations into next steps a non-marketer can follow"
```

**Cierre de la etapa 1:** suite completa, revisión final de la rama, PR contra `feat/content-tool-3` (Steven decide). Además, aviso en el canal: las etiquetas de recomendación cambian en la UI. El contrato no cambia, pero la demo y el guion usan esas palabras.

---

## Etapa 2 · Leer un tema sin ser experto (B) y una sola puerta (D)

Mejora «elegir una oportunidad» y «obtener un brief»: menos pasos y menos cifras hasta llegar a qué publicar.

### Task 4: Tres propuestas de diseño para B y D

- [ ] Presentar al menos 3 propuestas (página o pestaña con bocetos) para:
  - **B:** la tarjeta del tema en lectura sencilla («De qué hablar · Por qué ahora · Idea de post») en el panel del Radar, en Esta semana y en la cabecera del expediente. Las cifras técnicas pasan al expediente o detrás de «Ver datos».
  - **D:** cómo se unen «Esta semana» y «Crear brief». Por ejemplo: Crear se vuelve solo «escribe de otro tema»; la semana absorbe Crear; o el «+» abre el compositor sobre la semana.
  - El caso «Publicar ya» junto a «Sin tendencia clara»: una frase que lo reconcilie u ocultar la etapa en lectura sencilla.
- [ ] Steven elige. Se anota la decisión en DESIGN.md §9 y se escribe `docs/superpowers/plans/<fecha>-usabilidad-2-lectura-sencilla.md` con tareas TDD como las de la etapa 1.

**Decidido para B, sea cual sea el diseño:**
- «Por qué ahora» lo escribe Python con plantillas a partir de cifras medidas (p. ej. «6 piezas nuevas en 3 días; antes, ninguna»). No es texto nuevo del LLM.
- El párrafo largo de `why_it_matters` se queda en el expediente.

**Abierto para B** (pregunta abierta 3): de dónde sale la «Idea de post». Hay tres opciones:
- un campo nuevo del LLM en `explain_opportunity` (cambia el contrato y exige re-ejecutar `analyze`; es de Melkin y hay que avisar);
- el `angle` del brief, generado al pulsar;
- reutilizar el gancho de «Por qué funcionó» como pista.

## Etapa 3 · Primer uso guiado (E)

Mejora el primer paso del recorrido: una persona nueva sabe por dónde empezar.

### Task 5: Tres propuestas para el primer uso

- [ ] **3a (sin F):** propuestas para:
  - un «empieza aquí» sin sesión (qué hace la app en 3 pasos y un ejemplo de semana y brief con el chip «Ejemplo», DESIGN.md §9);
  - después del login, completar «Tu marca» en un asistente de 3 pasos que usa el `PUT /profile` existente;
  - estados vacíos de Calendario y Briefs que llevan al siguiente paso.
- [ ] **3b (con F):** el recorrido de onboarding de `radar-configurable` §5.1 (web de la empresa → borrador de perfil → «¿Qué vigilamos por ti?» → «Armando tu radar»). Los bocetos ya están aprobados; se construye en la etapa 4.
- [ ] Steven elige para 3a y se escribe `…-usabilidad-3-primer-uso.md`.

## Etapa 4 · Radar por sector (F)

El producto pasa de «radar de IA para 30X» a «radar para tu negocio». Es el spec `2026-11-26-radar-configurable-design.md` (enfoque B, recolección compartida y análisis por empresa, aprobado el 26/11).

- [ ] Cerrar el spec: está en «borrador para aprobar» y §6.8 tiene decisiones de Claude pendientes de revisar.
- [ ] Decisión de equipo antes de empezar: CLAUDE.md §12 pone «multi-tenant» fuera de alcance. Si F sigue, se actualiza CLAUDE.md y se reparte el ownership (§3):
  - Steven: recolección y modelo de datos;
  - Melkin: análisis por workspace, encaje por perfil y nueva validación de Jev para sectores nuevos.
- [ ] Partir el spec en planes propios, en este orden: modelo de datos y workspaces → recolección compartida → análisis por workspace → onboarding (etapa 3b) → prompts sin 30X (incluye Rad y el brief, `editorial_brief.v1.md`).
- [ ] Al terminar, se borra `brandNeutral.ts` (Task 1): los textos ya salen escritos para cada marca.

## Preguntas abiertas

1. ¿Se mantiene el nombre «30X Signal» del producto para cualquier cliente, o se renombra? No bloquea ninguna etapa.
2. ~~Etiquetas de la Task 3~~ **Decidido (28/11, Steven):** «Darle tu enfoque», «Guardar para después», «Ya está muy contado».
3. ~~Origen de la «Idea de post»~~ **Decidido (28/11, Steven, con autorización de Melkin):** un campo nuevo del LLM en `explain_opportunity` (cambio de contrato: se avisa en el canal y se re-ejecuta `analyze`).
4. ~~F y multi-tenant~~ **Decidido (28/11, Steven):** se aplaza. La etapa 4 queda para después; las etapas 1–3 siguen.
