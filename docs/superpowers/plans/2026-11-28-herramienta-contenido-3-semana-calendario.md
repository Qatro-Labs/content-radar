# Herramienta de contenido · Entrega 3: semana, calendario y navegación — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el equipo abra la app y vea «Tus N temas de esta semana», los reparta en sus días de publicación con un clic y cada día quede con su brief, y que lo vea todo en un calendario exportable.

**Architecture:**
- **Backend:** congela los temas de la semana en `weekly_picks` (una copia del payload, como pide el diseño configurable §6.8.6) a partir de la ejecución servida, con la primera petición a `GET /week`. Guarda cada día elegido en `calendar_entries`, que apunta a la copia y a su brief. Al elegir el día se genera el brief en la misma petición, con el canal y el formato de ese día y la ejecución de la que salió el tema.
- **Frontend:** `/` pasa a ser «Esta semana» (boceto D), el radar se mueve a `/temas`, y se añaden `/calendario` (boceto C) y `/briefs`.

**Tech Stack:** FastAPI, SQLAlchemy 2 + Alembic, Pydantic v2, pytest; Vue 3 + TanStack Vue Query + Vue Router, Vitest. Sin dependencias nuevas: el CSV y el iCal se escriben con la librería estándar.

**Spec:**
- `docs/superpowers/specs/2026-11-27-herramienta-de-contenido-design.md`: §5 (lenguaje), §6.1 (navegación), §6.2 (portada D), §6.4 (calendario C), §7.2 (calendario), §7.4 (endpoints), §7.5 (acceso), §7.6 (qué temas entran) y §9.3, §9.5, §9.6 y §9.8.
- `docs/superpowers/specs/2026-11-26-radar-configurable-design.md` §6.8.6, que congela la semana.
- Se apoya en las entregas 1 (PR #96) y 2 (PR #97).

## Global Constraints

- Lenguaje de la UI (spec §5): Publicar ya / Buscar ángulo / Esperar un caso real / Descartar · Empieza a crecer / Crece rápido / En su punto alto / Ya muy cubierto · «rinde 3× más que lo normal» · «N fuentes distintas». En la portada no aparecen ni momentum, ni saturación, ni scores de 0 a 100.
- Qué temas entran (spec §7.6): solo los de recomendación `publish_now` o `find_angle`, con `audience_fit_score` distinto de null, en orden de ranking, hasta `posts_per_week`, que es el número de `publishing_days` del perfil. **Nunca se rellena** con otros temas.
- Regla 3 de CLAUDE.md: si hay menos temas que días, se muestran los que hay y se dice por qué.
- Acceso (spec §7.5): todo se lee sin sesión porque 30X es `public_demo`. Elegir día, quitar y marcar como publicada exigen ser miembro: con `require_editor` la API devuelve 401 o 403. Sin permiso, la UI esconde o desactiva esas acciones y explica: «Inicia sesión como miembro del equipo para planear».
- El calendario y los briefs apuntan a la copia congelada (`weekly_picks`), nunca solo a un `opportunity_id` (spec §7.2).
- El estado «publicada» se marca a mano (§9.6).
- **Regla de 3 propuestas:** toda pantalla o estado que no tenga boceto pasa por ella antes de construirse. Para eso está la Task 4, que para la ejecución hasta que Steven elija.
- Contrato compartido: avisar en el canal antes de mergear. Los tipos TS se regeneran con `pnpm gen:api`. Claude nunca mergea.
- UI en español; código en inglés; comentarios solo para el porqué (`.claude/rules/engineering-standards.md`).

## Review Focus

1. **Dos personas eligen el mismo día a la vez, o el mismo tema para dos días:** la segunda petición recibe un 409 con un mensaje para la persona, y nunca quedan dos entradas en el mismo hueco. → Task 2.
2. **La ejecución servida cambia a mitad de semana** (un `analyze` nuevo o un cambio de `DEMO_RUN_ID`): la portada sigue mostrando los temas congelados del lunes, y un brief se puede seguir generando desde una copia de una ejecución anterior. → Task 1 y Task 2.
3. **El LLM falla al elegir el día:** la entrada queda guardada como «Preparando brief» con su error, y se puede reintentar. No se pierde el día elegido ni sale un brief a medias. → Task 2.
4. **Cambia el perfil a mitad de semana** (otros días de publicación): los huecos se recalculan con el perfil vigente. Una entrada en un día que ya no publica sigue apareciendo en el calendario, no se borra en silencio. → Task 1 y Task 3.
5. **Texto de los temas en CSV e iCal:** comas, comillas, saltos de línea y `;` no rompen ninguno de los dos archivos, y un tema que empieza por `=` no se convierte en fórmula al abrir el CSV. → Task 3.

## Rama, orden y decisiones

- **R1 · Rama `feat/content-tool-3`, creada desde `feat/content-tool-2`.** El PR va contra `feat/content-tool-2` mientras #96 y #97 no estén en `main`.
- **R2 · Orden pensado para el lunes 30/11.** Tasks 1–2 (el backend de la semana) y 4–6 (navegación y portada) son lo mínimo para enseñar «elijo el día → tengo el brief». El calendario (3 y 7) y «+ Calendario» en el expediente (8) vienen después. Si se acaba el tiempo, se cortan por el final.
- **R3 · Zona horaria de la semana:** constante `WEEK_TIMEZONE = "America/Bogota"`. La semana va de lunes a domingo. El diseño configurable la saca de la región del workspace, pero con un solo workspace basta una constante con nombre.
- **R4 · Cuándo se congela la semana:** solo con la primera lectura de `GET /week` en esa semana. El diseño (§9.8) también la congela con el primer `analyze` del lunes, pero eso no hace falta mientras la portada sea el único consumidor. Un candado consultivo por workspace y semana evita congelarla dos veces.
- **R5 · El brief se genera en la misma petición `POST /calendar`, no en segundo plano.** En Railway no hay cola de trabajos, y una tarea de fondo perdida dejaría el hueco en «Preparando brief» para siempre. La UI muestra «Preparando brief…» mientras espera la respuesta. Primero se guarda la entrada y después se genera; si el LLM falla, la entrada queda con `status = brief_pending` y `brief_error`, y se reintenta con `POST /calendar/{id}/brief`.
- **R6 · El brief del día usa** el canal y el formato del día del perfil, `goal` del perfil (§9.9) y la ejecución de la que salió el tema (`weekly_picks.run_id`). Se guarda como brief del equipo, así que también aparece en «Briefs». Cuenta para el límite de briefs, igual que `POST /editorial/brief`.
- **R7 · Huecos «Sin tema»:** se calculan, no se guardan (spec §7.2), y solo para la semana actual, que es la única con temas congelados.
- **R8 · Desde el expediente** (§6.2, último punto): `POST /calendar` acepta `opportunity_id` en lugar de `pick_id`. Si el tema no está en la copia de la semana, se congela como pick extra con `selected = false`, que no cuenta como tema de la semana.
- **R9 · Un tema, un día:** las restricciones únicas son `(workspace_id, date)` y `(weekly_pick_id)`.

---

### Task 1: La semana congelada y `GET /week`

**Files:**
- Create:
  - `backend/app/models/planning.py` (`WeeklyPickRecord`)
  - `backend/app/schemas/week.py`
  - `backend/app/services/week.py`
  - `backend/app/api/routes/week.py`
  - migración `weekly picks and calendar entries` (también crea la tabla de la Task 2, para que haya una sola migración)
- Modify: `backend/app/models/__init__.py`, `backend/app/main.py` (router), `backend/app/services/opportunities.py` (`get_served_in_run`)
- Test: `backend/tests/test_week.py`

**Interfaces:**
- Consumes: `list_served` y `served_run_id` de `services/opportunities.py`; `current_profile` y `workspace_access` (entrega 1); `RadarProfile.publishing_days`.
- Produces:
  - Tabla `weekly_picks`, con los campos:
    - `id`
    - `workspace_id` (FK)
    - `week_start: date`
    - `run_id: int`
    - `opportunity_id: str`
    - `position: int`, el puesto en la semana, desde 1; los extras van detrás
    - `selected: bool`
    - `payload: JSONB` (Opportunity)
    - `evidence: JSONB` (`list[Evidence]`)
    - `created_at`

    La restricción única es `(workspace_id, week_start, opportunity_id)`.
  - Tabla `calendar_entries`, que usa la Task 2. Se crea ya en esta migración con:
    - `id`
    - `workspace_id`
    - `weekly_pick_id` (FK, única)
    - `date: date`
    - `day: str`
    - `channel: str`
    - `format: str`
    - `status: str` (`brief_pending` | `brief_ready` | `published`)
    - `brief_id: int | None` (FK a `editorial_briefs` con `ondelete SET NULL`)
    - `brief_error: str | None`
    - `published_at`
    - `created_by`
    - `created_at`

    La restricción única es `(workspace_id, date)`, y hay un índice en `(workspace_id, date)`.
  - Constantes `WEEK_TIMEZONE = ZoneInfo("America/Bogota")` y `WEEKLY_RECOMMENDATIONS = {Recommendation.PUBLISH_NOW, Recommendation.FIND_ANGLE}`.
  - `def week_start(now: datetime) -> date`: el lunes de la semana de `now` en `WEEK_TIMEZONE`.
  - `def pick_topics(items: Sequence[ServedOpportunity], count: int) -> list[ServedOpportunity]`: función pura con la regla de §7.6, que conserva el orden.
  - `async def current_week(session, workspace: WorkspaceRecord, *, now: datetime, can_edit: bool) -> WeekView`: congela la semana si no existe (R4) y construye la vista.
  - `async def get_served_in_run(session, run_id: int, opportunity_id: str) -> ServedOpportunity | None` en `services/opportunities.py`.
  - Schemas en `schemas/week.py`:
    - `WeekPick`: `id: int`, `position: int`, `opportunity: Opportunity`, `evidence: list[Evidence]`, `entry_id: int | None`.
    - `WeekSlot`: `day: Weekday`, `date: date`, `channel: BriefPlatform`, `format: BriefFormat`, `entry: CalendarEntry | None`.
    - `CalendarEntry`: `id`, `date`, `day`, `channel`, `format`, `status: EntryStatus`, `pick_id`, `opportunity_id`, `topic`, `brief_id: int | None`, `brief_error: str | None`, `angle: str | None`, `hook: str | None`, `published_at: datetime | None`, `outside_profile: bool`. Los dos últimos campos de texto salen del brief guardado. `outside_profile` es true si el día ya no está en el perfil.
    - `WeekView`: `week_start: date`, `week_end: date`, `target_count: int`, `picks: list[WeekPick]`, que solo trae los `selected`, `slots: list[WeekSlot]`, `extra_entries: list[CalendarEntry]`, que son las entradas de días que ya no están en el perfil, `eligible_count: int`, `total_topics: int`, que es la M de «Ver todos los temas (M)», y `can_edit: bool`.
    - `EntryStatus(StrEnum)`: `BRIEF_PENDING = "brief_pending"`, `BRIEF_READY = "brief_ready"`, `PUBLISHED = "published"`.
  - Ruta `GET /api/v1/week` → `WeekView`. Usa `workspace_access`, que es pública para un workspace `public_demo`. Si no hay ejecución servida, devuelve 503 con el mensaje «Todavía no hay temas analizados».

- [ ] **Step 1: Write the failing tests** (`tests/test_week.py`)

```python
def test_week_start_is_monday_in_bogota(): ...
    # 2026-11-30 03:00 UTC (domingo 22:00 en Bogotá) → 2026-11-23
@pytest.mark.parametrize(..., ids=["publish_now", "find_angle", "wait", "discard", "no_fit"])
def test_pick_topics_keeps_only_publishable_topics_with_fit(): ...
def test_pick_topics_never_fills_up_to_count(): ...
    # 2 elegibles y count 3 → 2
async def test_get_week_freezes_picks_once(session, client): ...
    # dos GET seguidos → mismas ids de picks; una sola fila por tema
async def test_week_keeps_its_picks_when_the_served_run_changes(session, client): ...
    # congelar, añadir una ejecución nueva con otros temas, GET → los mismos temas
async def test_slots_follow_the_current_profile(session, client): ...
    # perfil con mon/wed/fri → 3 huecos con fecha, canal y formato; cambiar el perfil → otros huecos
async def test_week_is_public_but_reports_can_edit(session, client): ...
    # sin token: 200 y can_edit false; con miembro: can_edit true
async def test_week_without_served_run_is_503(session, client): ...
```

- [ ] **Step 2: Run them to verify they fail**
Run: `cd backend && uv run pytest tests/test_week.py -q`
Expected: FAIL (el módulo no existe)

- [ ] **Step 3: Implement** la migración (`uv run alembic revision --autogenerate -m "weekly picks and calendar entries"`, revisada a mano), los modelos, los schemas, el service y la ruta. La congelación toma `pg_advisory_xact_lock(hashtext('weekly_picks:{workspace_id}:{week_start}'))` y vuelve a comprobar antes de insertar.

- [ ] **Step 4: Run them, then the whole suite**
Run: `cd backend && uv run pytest -q && uv run ruff check . && uv run ruff format --check . && uv run pyright app/services/week.py app/api/routes/week.py app/schemas/week.py app/models/planning.py && uv run alembic upgrade head`
Expected: todo en verde

- [ ] **Step 5: Commit** — `git commit -m "Freeze the topics of the week and serve them at GET /week"`

### Task 2: Elegir día, quitar y marcar como publicada

**Files:**
- Create: `backend/app/services/calendar.py`, `backend/app/api/routes/calendar.py`
- Modify:
  - `backend/app/services/user_briefs.py` (`create_brief` acepta `run_id`)
  - `backend/app/services/editorial.py` (`_prepare` acepta `run_id`)
  - `backend/app/schemas/week.py` (cuerpos de las peticiones)
  - `backend/app/main.py`
- Test: `backend/tests/test_calendar.py`

**Interfaces:**
- Consumes: `WeeklyPickRecord`, `CalendarEntryRecord`, `CalendarEntry`, `week_start`, `get_served_in_run` (Task 1); `require_editor`, `get_briefer` y `admit_brief` (o el limitador de briefs) de la ruta editorial.
- Produces:
  - `generate_brief`, `generate_metered_brief` y `user_briefs.create_brief` ganan `run_id: int | None = None`, solo por palabra clave. Con valor, la oportunidad se busca con `get_served_in_run` y el brief guardado se queda con ese `run_id`. Sin él, se comportan como hoy.
  - `ScheduleRequest`: `day: Weekday` y exactamente uno de `pick_id: int | None` u `opportunity_id: str | None`. Si llegan los dos o ninguno, es un 422.
  - `UpdateEntryRequest`: `published: bool`.
  - `POST /api/v1/calendar` (`require_editor` y el límite de briefs) → 201 `CalendarEntry`, con el brief ya generado o con `brief_error`.
    - 409 «Ese día ya tiene un tema.» si el hueco está ocupado.
    - 409 «Ese tema ya está en el calendario.» si el tema ya tiene día.
    - 422 «Tu marca no publica ese día.» si el día no está en el perfil.
    - 404 si el pick no es de esta semana o si la oportunidad no está en la ejecución servida.
  - `POST /api/v1/calendar/{id}/brief` (`require_editor` y el límite de briefs) → `CalendarEntry`. Reintenta el brief; si la entrada ya tiene brief, devuelve un 409.
  - `PATCH /api/v1/calendar/{id}` (`require_editor`) con `{published}`: `true` → `published` y `published_at = now`. `false` → `brief_ready` si tiene brief y `brief_pending` si no, con `published_at = null`.
  - `DELETE /api/v1/calendar/{id}` (`require_editor`) → 204. El brief sigue en «Briefs del equipo».
  - Todos devuelven 404 para una entrada de otro workspace.

- [ ] **Step 1: Write the failing tests** (`tests/test_calendar.py`, con `FakeBriefer` y el token de miembro de `tests/test_auth.py`)

```python
async def test_member_schedules_a_pick_and_gets_its_brief(...): ...
    # 201, status brief_ready, brief_id guardado en editorial_briefs del workspace, platform/format del día del perfil
async def test_brief_uses_the_run_of_the_pick(...): ...
    # congelar, servir otra ejecución sin ese tema, programar → brief generado desde la ejecución del pick
async def test_busy_day_is_409_and_keeps_one_entry(...): ...
async def test_scheduled_topic_cannot_take_a_second_day(...): ...
async def test_day_outside_the_profile_is_422(...): ...
async def test_llm_failure_keeps_the_entry_pending_with_its_error(...): ...
    # FakeBriefer(fail=True) → 201, status brief_pending, brief_error con texto; retry con briefer bueno → brief_ready
async def test_opportunity_from_the_dossier_becomes_an_extra_pick(...): ...
    # opportunity_id que no está en la semana → pick selected=False; no aparece en WeekView.picks
async def test_mark_published_and_back(...): ...
async def test_delete_frees_the_day_and_keeps_the_brief(...): ...
@pytest.mark.parametrize(..., ids=["anonymous-401", "stranger-403"])
async def test_writes_need_a_member(...): ...
```

- [ ] **Step 2: Run them to verify they fail**
Run: `cd backend && uv run pytest tests/test_calendar.py -q`
Expected: FAIL

- [ ] **Step 3: Implement** el service y las rutas. La entrada se guarda y se confirma antes de llamar al LLM (R5), con `IntegrityError` → 409 para las carreras. El texto de `brief_error` es el mensaje de `BriefError`, que ya se puede mostrar a la persona.

- [ ] **Step 4: Run the whole suite and checks**
Run: `cd backend && uv run pytest -q && uv run ruff check . && uv run ruff format --check . && uv run pyright app/services/calendar.py app/api/routes/calendar.py app/services/editorial.py app/services/user_briefs.py`
Expected: todo en verde

- [ ] **Step 5: Commit** — `git commit -m "Schedule a topic on a publishing day and write its brief"`

### Task 3: Listado del calendario y exportación CSV e iCal

**Files:**
- Create: `backend/app/services/calendar_export.py`
- Modify: `backend/app/services/calendar.py`, `backend/app/api/routes/calendar.py`, `CLAUDE.md` §6 (endpoints)
- Test: `backend/tests/test_calendar_list.py`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces:
  - `CalendarTab(StrEnum)`: `UPCOMING = "upcoming"`, `PUBLISHED = "published"` y `ALL = "all"`.
  - `GET /api/v1/calendar?tab=upcoming|published|all` → `CalendarList`, que tiene `weeks: list[CalendarWeek]`. Cada `CalendarWeek` tiene `week_start` y `rows: list[CalendarRow]`, y cada `CalendarRow` tiene `date`, `day`, `channel`, `format` y `entry: CalendarEntry | None`. Una fila con `entry = None` es un hueco «Sin tema», que solo se calcula para la semana actual (R7).
    - `upcoming`: fecha ≥ hoy en `WEEK_TIMEZONE` y sin publicar, con los huecos de la semana actual.
    - `published`: solo las entradas publicadas.
    - `all`: todo.
    - Las semanas y las filas van en orden de fecha, ascendente en `upcoming` y descendente en las otras dos.
  - `GET /api/v1/calendar.csv?tab=` → `text/csv; charset=utf-8` con BOM, para que Excel lea las tildes. Las columnas son `fecha,día,tema,formato,canal,estado`, con los rótulos en español de §5 y §6.4.
  - `GET /api/v1/calendar.ics?tab=` → `text/calendar`. Un evento de día completo por entrada: `SUMMARY` = «{formato} · {tema}», `DESCRIPTION` = ángulo y gancho si los hay, y `UID` = `calendar-{id}@30x-signal`.
  - Funciones puras `rows_to_csv(rows) -> str` y `entries_to_ics(entries, now) -> str` en `calendar_export.py`.

- [ ] **Step 1: Write the failing tests**

```python
async def test_upcoming_lists_this_week_with_empty_slots(...): ...
async def test_published_tab_only_lists_published_entries(...): ...
async def test_entry_on_a_day_no_longer_in_the_profile_still_listed(...): ...
def test_csv_quotes_commas_quotes_and_newlines(): ...
def test_csv_neutralizes_formula_prefixes(): ...      # tema "=HYPERLINK(...)" → "'=HYPERLINK(...)"
def test_ics_escapes_commas_semicolons_and_newlines_and_folds_long_lines(): ...
async def test_exports_are_public_for_the_demo_workspace(...): ...
```

- [ ] **Step 2: Run them to verify they fail**
Run: `cd backend && uv run pytest tests/test_calendar_list.py -q`
Expected: FAIL

- [ ] **Step 3: Implement**. En el iCal se escapan `\`, `;`, `,` y los saltos de línea, y las líneas se pliegan a 75 octetos (RFC 5545). En el CSV se usa `csv.writer`, y un `'` delante neutraliza los valores que empiezan por `=`, `+`, `-` o `@`.

- [ ] **Step 4: Run the whole suite and checks**, y luego `cd frontend && pnpm gen:api` con la API en marcha.
Expected: todo en verde; `api.ts` regenerado

- [ ] **Step 5: Commit** — `git commit -m "List the calendar by week and export it as CSV and iCal"`

### Task 4: Propuestas de diseño para lo que no tiene boceto (para la ejecución)

Los bocetos aprobados son la portada D (`artboard-Combinada`) y el calendario C (`artboard-CalAgenda`). Esta tarea no escribe código de producto.

- [ ] **Step 1:** Añadir al lienzo (artifact `SPhz4VdbFSCZZ7mrNxvPDA`, página nueva «Semana y calendario · estados (elige)») 3 propuestas A/B/C para cada uno de estos casos:
  1. **Navegación:** las 5 entradas de §6.1, y dónde quedan Explorar («Lo que está funcionando») y Crear, que no están en la lista. Rad necesita un ancla para Explorar.
  2. **Estados de un hueco y de una tarjeta:** «Preparando brief…» durante 10–20 s, error del brief con «Reintentar», confirmación o deshacer al quitar un tema, y la vista sin sesión con «Inicia sesión como miembro del equipo para planear».
  3. **Semana corta o vacía:** 0 temas elegibles y menos temas que días, con la nota de §6.2.
- [ ] **Step 2:** **Parar y pedir a Steven que elija.** Registrar la elección en el ledger como `Task 4: Decision: …` y en `DESIGN.md` §9.

### Task 5: Navegación, rutas y composables

**Files:**
- Create: `frontend/src/api/week.ts`, `frontend/src/api/calendar.ts`, `frontend/src/views/BriefsView.vue`
- Modify:
  - `frontend/src/router/index.ts`
  - `frontend/src/router/routeNames.ts`
  - `frontend/src/components/layout/AppHeader.vue`
  - `frontend/src/lib/agentTargets.ts`, si cambia un ancla (según la Task 4)
  - las vistas que hoy muestran «Briefs del equipo» dentro de Crear
- Test: `frontend/src/router/__tests__/routes.spec.ts`, `frontend/src/api/__tests__/week.spec.ts` y `frontend/src/components/layout/__tests__/AppHeader.spec.ts` (los que ya existen se amplían)

**Interfaces:**
- Consumes: los tipos regenerados de las Tasks 1–3 y la decisión de navegación de la Task 4.
- Produces:
  - Nombres de ruta nuevos: `RouteName.Week` (`/`), `RouteName.Topics` (`/temas`, que antes era Discover), `RouteName.Calendar` (`/calendario`) y `RouteName.Briefs` (`/briefs`). `RouteName.Discover` se renombra a `Topics` en todo el código, y `/explore/:id` se mantiene.
  - Composables:
    - `useWeek()`: query `['week', email]`, condicionada a `isReady`, como `useProfile`.
    - `useCalendar(tab: Ref<CalendarTab>)`.
    - `useScheduleTopic()`, `useRetryBrief()`, `useMarkPublished()` y `useUnschedule()`: las mutaciones invalidan `['week']` y `['calendar']`. `useScheduleTopic` no reintenta.
  - La cabecera queda con «Esta semana · Todos los temas · Calendario · Briefs · Tu marca» y la decisión de la Task 4 para Explorar y Crear.

- [ ] **Step 1: Write the failing tests:**
  - `/` resuelve a Week y `/temas` a Topics;
  - un enlace antiguo con filtros de radar (`/?tab=ranking&lifecycle=…`) redirige a `/temas` conservando la query;
  - la cabecera tiene las 5 entradas en ese orden y marca la activa;
  - `useScheduleTopic` invalida la semana y el calendario.
- [ ] **Step 2: Run them to verify they fail** — `cd frontend && pnpm test -- routes AppHeader week`
- [ ] **Step 3: Implement.** La redirección es un `beforeEnter` en `/`: si llega alguna query del radar (`tab`, `lifecycle`, `recommendation`, `topic`, `sort`), va a `/temas` con la misma query, porque Rad y los enlaces compartidos usan esas URLs. Rad navega por nombre de ruta: comprobar que `useRadarAgent` usa `Topics`.
- [ ] **Step 4: Run** `cd frontend && pnpm test && pnpm lint && pnpm type-check && pnpm build` — Expected: PASS
- [ ] **Step 5: Commit** — `git commit -m "Add the week, calendar and briefs routes to the navigation"`

### Task 6: Portada «Esta semana» (boceto D)

**Files:**
- Create:
  - `frontend/src/views/WeekView.vue`
  - `frontend/src/components/week/WeekStrip.vue` (la franja «Tu semana»)
  - `frontend/src/components/week/WeekTopicCard.vue`
  - `frontend/src/components/week/DayPicker.vue`
  - `frontend/src/lib/weekView.ts` (textos y formateo puros)
- Test: `frontend/src/lib/__tests__/weekView.spec.ts` y `frontend/src/views/__tests__/WeekView.test.ts`

**Interfaces:**
- Consumes: `useWeek`, `useScheduleTopic`, `useUnschedule` y `useRetryBrief` (Task 5); los estados elegidos en la Task 4; las etiquetas de etapa y recomendación que ya hay en `lib/`.
- Produces, en `lib/weekView.ts`, funciones puras con estos textos exactos:
  - `weekTitle(count: number): string` → «Tus 3 temas de esta semana» («Tu tema de esta semana» si es 1).
  - `weekRange(start: string, end: string): string` → «30 nov – 6 dic».
  - `slotLabel(slot: WeekSlot): string` → «Lun · Reel».
  - `filledCount(slots: WeekSlot[]): string` → «2 de 3 días con tema».
  - `shortfallNote(view: WeekView): string | null` → «Esta semana solo 2 temas pasan el filtro; el tercer día puedes elegir de Todos los temas.», o null si no falta ninguno.
  - `topicFigures(o: Opportunity): string` → «12 fuentes distintas · 2 piezas rinden 3× más que lo normal». Si hay 0 outliers, solo las fuentes; si falta un dato, no se inventa.
  - `scheduledLabel(entry: CalendarEntry): string` → «En calendario · Lun 30».

  La pantalla sigue el boceto D:
  - título y línea con la semana;
  - la franja de huecos;
  - las tarjetas numeradas con chips de recomendación y etapa, el porqué en una línea, las cifras, «+ Calendario» (que abre el selector de día con los días ocupados apagados), «Abrir brief» y «Ver evidencia» desplegable;
  - «Ver todos los temas (M) →».

  Sin permiso para editar, las acciones siguen la decisión de la Task 4.

- [ ] **Step 1: Write the failing tests:**
  - las funciones de `weekView.ts`, con los textos de arriba, incluidos los casos de 1, de 0 outliers y de un dato ausente;
  - en `WeekView`: elegir un día llama a la mutación con `{pick_id, day}` y el hueco pasa a «Preparando brief…»;
  - un día ocupado sale desactivado en el selector;
  - sin `can_edit` no hay botones de planear;
  - un error de brief muestra el estado de la Task 4 con «Reintentar»;
  - un texto con marcado en `why_it_matters` se pinta como texto.
- [ ] **Step 2: Run them to verify they fail** — `cd frontend && pnpm test -- weekView WeekView`
- [ ] **Step 3: Implement** con los tokens de `DESIGN.md` y los componentes de `components/ui/`.
- [ ] **Step 4: Run** `pnpm test && pnpm lint && pnpm type-check && pnpm build`, y después mirarla en el navegador contra el boceto D (`/run`).
- [ ] **Step 5: Commit** — `git commit -m "Add the Esta semana home with the week strip and topic cards"`

### Task 7: Calendario (boceto C)

**Files:**
- Create: `frontend/src/views/CalendarView.vue`, `frontend/src/components/calendar/CalendarTable.vue` y `frontend/src/lib/calendarView.ts`
- Test: `frontend/src/lib/__tests__/calendarView.spec.ts` y `frontend/src/views/__tests__/CalendarView.test.ts`

**Interfaces:**
- Consumes: `useCalendar`, `useMarkPublished` (Task 5) y `GET /calendar.csv|.ics`, como enlaces de descarga normales.
- Produces: pestañas «Próximas · Publicadas · Todas», guardadas en la URL (`?tab=`); una tabla agrupada por semana con las columnas fecha, tema, formato, canal y estado; y una fila desplegable con ángulo, gancho, «Abrir brief» y «Marcar como publicada» o «Marcar como pendiente».
  - Un hueco sin tema enlaza a «Esta semana».
  - Las entradas con `outside_profile` llevan la nota «Ya no publicas este día».
  - `statusLabel(entry | null)` devuelve «Sin tema», «Preparando brief», «Brief listo» o «Publicada».

- [ ] **Step 1: Write the failing tests:**
  - `statusLabel` para los 4 estados;
  - las pestañas cambian `?tab=`;
  - desplegar una fila muestra el ángulo;
  - «Marcar como publicada» llama a la mutación;
  - sin permiso, ese botón no aparece;
  - los enlaces de exportación apuntan a `calendar.csv?tab=…` y `calendar.ics?tab=…`.
- [ ] **Step 2: Run them to verify they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** las comprobaciones del frontend y mirarlo en el navegador contra el boceto C.
- [ ] **Step 5: Commit** — `git commit -m "Add the calendar agenda with tabs, status and exports"`

### Task 8: «+ Calendario» desde el expediente

**Files:** Modify `frontend/src/components/dossier/DossierHeader.vue`, y reutilizar `DayPicker.vue`. Test: el spec que ya existe de `DossierHeader`.

**Interfaces:** consume `useWeek` (para saber qué días están ocupados) y `useScheduleTopic` con `{opportunity_id, day}` (R8).

- [ ] **Step 1: Write the failing tests:**
  - el botón abre el selector con los días ocupados apagados;
  - elegir un día llama a la mutación con `opportunity_id`;
  - si el tema ya tiene día, se ve «En calendario · Lun 30» y no el botón;
  - sin permiso, no hay botón.
- [ ] **Step 2–5:** fallar, implementar, comprobar y commit — `git commit -m "Let the dossier add its topic to the calendar"`

### Task 9: Ensayo de demo (lo hace el controlador)

- [ ] En local, como miembro (o con un token de prueba por la API, si no se puede iniciar sesión):
  1. abrir `/` y ver los temas congelados;
  2. elegir un día y ver «Preparando brief…» y después «Brief listo»;
  3. abrir el brief: debe llevar el formato y el canal del día;
  4. ver la entrada en el calendario;
  5. marcarla como publicada;
  6. exportar el CSV y el iCal, y abrir los dos.
- [ ] Hacer capturas de la portada, la franja llena y el calendario para el ensayo y el vídeo de respaldo.
- [ ] Dejar la base local como estaba: quitar las entradas de prueba con la UI o con `DELETE /calendar/{id}`.

---

## Cierre de la entrega

- [ ] Suites completas en verde en el backend y el frontend.
- [ ] Aviso de cambio de contrato en el canal: `GET /week`, `/calendar`, `/calendar.csv`, `/calendar.ics`, las tablas `weekly_picks` y `calendar_entries`, y las rutas nuevas del frontend (`/` → Esta semana, radar en `/temas`).
- [ ] Aviso a David: rutas y navegación nuevas, y las pantallas D y C.
- [ ] Abrir el PR contra `feat/content-tool-2`, o contra `main` si #96 y #97 ya están mergeados. Claude no mergea.
