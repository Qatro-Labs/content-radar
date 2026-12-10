# Design System: 30X Signal

> Fuente de verdad visual del frontend (formato DESIGN.md de Google Stitch). Se lee antes de tocar UI.
> Las vistas y su contenido están en `.claude/rules/frontend.md`; el stack, en `CLAUDE.md` §9.
> Referencia aprobada el 17/10: artboard **D · Claro (A + C)** del canvas
> [30X Signal — Direcciones visuales](https://claude.ai/artifact/BVjFhXdfVVXrpB2yucQmsT) (privado: pedir acceso).
> El agente del Radar se aprobó el mismo día en el artboard **E · Agente sobre el radar** (D + agente).
> Los datos y las ejecuciones del canvas son de ejemplo.
> La arquitectura de vistas se revisó el 17/10 por la noche en el canvas
> [30X Signal — Arquitectura de vistas](https://claude.ai/artifact/76g911QRiq6PabeLYhyLPp) (privado), con datos
> reales del run #29: **D2 · Radar** (sin selección por defecto, panel lateral «Esta semana»), **Explorar sin tema**
> («Lo que está funcionando») y **Expediente del tema** (el artboard I del primer canvas). Donde este documento y D
> no coinciden, manda D2.

## 1. Atmósfera

Instrumento de precisión sobre papel claro. Una sala de control de datos editoriales, pero luminosa: tinta casi negra
sobre gris muy pálido, tarjetas blancas y un único color de señal, un lima de rotulador, que marca lo que merece
publicarse. El radar es el protagonista; todo lo demás explica lo que el radar muestra.

**Ninguna vista pide «elige algo».** El Radar arranca sin tema seleccionado y cada estado inicial ya responde una
pregunta: el Radar, qué conviene publicar esta semana; Explorar, qué piezas están funcionando. Elegir un tema abre una
vista previa en el panel lateral, sin salir del radar; el detalle completo vive en el expediente del tema.

- **Densidad 6 · "Daily App Balanced".** Denso donde hay datos (ranking, panel de detalle), aireado alrededor.
- **Variación 4 · "Offset Asymmetric".** Rejilla estable de producto, con bloques de ancho desigual (radar 2:1 panel).
- **Movimiento 5 · "Fluid CSS".** Un solo efecto llamativo por vista (en el Radar: el barrido y el ping); el resto
  son microinteracciones que siguen a la selección. Mientras el agente actúa, el efecto es su presencia (§7).

**El agente maneja la página.** Se le pregunta desde una barra fija abajo y responde moviendo el Radar: pulsa los
mismos filtros que una persona, resalta burbujas, abre el detalle y cita la evidencia. No es un chat en un cajón
lateral: la respuesta ocurre en la página y la barra solo lleva la pregunta, los pasos y el texto final.

Jerarquía de lectura en cada pantalla: **score → evolución → explicación → acción**.

Linaje: de la dirección A (Mission Control) se quedan los cuadrantes con nombre, la mira con lectura en los ejes,
el ranking denso, los contadores y "Qué no sabemos". De la C (Liquid Signal) se quedan las tarjetas redondeadas, la
tipografía display con carácter, el anillo de score, la tarjeta flotante sobre el radar y "Para quién importa"
con lectura en una frase. De ninguna: monoespaciada decorativa, glows, cristal ni gradientes.

## 2. Paleta y roles

Una sola familia de grises fríos (sin mezclar con grises cálidos). Nunca negro puro.

**Base**

- **Lienzo** (#F2F3F5) — fondo de la página.
- **Superficie** (#FFFFFF) — tarjetas, panel, tabla, tooltips.
- **Superficie hundida** (#F6F7F8) — baldosas dentro de una tarjeta (stats), hover de filas.
- **Fondo del gráfico** (#F7F8F9) — área del radar.
- **Pista** (#ECEEF1) — fondo de barras y del anillo de score.
- **Control** (#E6E8EB) — pista de los segmented controls sobre el lienzo; dentro de una tarjeta, #F2F3F5.
- **Línea de dato** (#E2E5E9) — solo ejes y líneas medias del radar. **Línea de tabla** (#EEF0F2) — solo filas del ranking.

**Tinta**

- **Tinta** (#121418) — texto principal, botón primario, anillo de score, barras de score y selección.
- **Tinta de lectura** (#22262C) — párrafos largos ("Por qué importa").
- **Tinta suave** (#3D434C) — texto secundario y celdas de tabla.
- **Etiqueta** (#4A505A) — etiquetas de controles y de métricas.
- **Apagado** (#626873) — metadatos, ejes, nota al pie. Mínimo para texto: no usar grises más claros.

**Señal (único acento)**

- **Lima señal** (#C6F432) — solo como **relleno bajo tinta**: "Publicar ya", cuadrante "Prioridad", fila
  seleccionada, segmento "En español" de "Para quién importa", marca del logo. Nunca como texto ni como línea fina
  sobre blanco (no tiene contraste).
- **Lavado de señal** (rgba(198, 244, 50, 0.16)) — cuadrante "Prioridad". Fila seleccionada: 0.18.

**Etapa del ciclo de vida** (son estados, no acentos; se distinguen también por luminosidad)

| Etapa      | Relleno (burbuja) | Trazo (ping, latido) | Fondo del chip | Texto del chip |
| ---------- | ----------------- | -------------------- | -------------- | -------------- |
| Empieza a crecer | #3D7BFF           | #3D7BFF              | #E8F0FF        | #1D4FC4        |
| Crece rápido | #B5E61D           | #6E8F00              | #EEF9CC        | #3C5A00        |
| En su punto alto | #FF9A3C           | #E07A14              | #FFF0E0        | #9A4A00        |
| Ya muy cubierto | #F0565C           | #F0565C              | #FDE8E9        | #B0262C        |
| Sin etapa  | hueco (blanco)    | #8A919C discontinuo  | #F0F1F3        | #50565F        |

**Otros roles**

- **Aviso** (#FFF4E5, texto #8A4B00) — avisos y chip "Datos de ejemplo": #FFF0DC / #8A4B00.
- **Negativo** (#B0262C) — aceleración negativa, "Ya está muy contado" (fondo #FDE8E9).
- **Neutro de acción** (#F0F1F3, texto #22262C) — "Darle tu enfoque" y "Guardar para después".
- **Saturación** (#FF9A3C) — barra de saturación (es una alerta suave, no un logro).
- **Audiencia** — Tech #121418 · Negocio #8A919C · En español = Lima señal.

**Tema oscuro** (desde el 10/12; valores en el bloque `.dark` de `main.css`)

- **Cómo se activa:** sigue el modo del sistema hasta que la persona elige con el botón sol/luna de la cabecera;
  la elección se guarda en el navegador (`signal-theme`, `frontend/src/composables/useTheme.ts`). Un script en `frontend/index.html` pone la
  clase antes de pintar, para no abrir en claro y saltar a oscuro.
- **Misma familia de grises fríos, nunca negro puro.** Lienzo #0F1114, Superficie #181B20, Superficie hundida #1F2228,
  Fondo del gráfico #14171B. La separación sigue siendo el tono: la tarjeta es más clara que el lienzo, sin borde ni
  sombra.
- **La Tinta se invierte** a #ECEEF1 (texto, botón primario, barras, anillo de score), con texto #121418 encima.
  Apagado #9AA0AA, Etiqueta #B0B5BD, Tinta suave #C2C7CE.
- **Lima señal** igual (#C6F432), siempre como relleno con texto #121418. Sobre la Tinta clara no se lee: las
  superficies de Tinta que llevan lima (el ojo de Rad, la vista previa de marca, el aviso de copiado, el check del
  brief) usan `.ink-panel`, que en oscuro las vuelve una superficie #2A2E35.
- **Etapas:** los rellenos se aclaran un paso (Empieza a crecer #5B8DFF) y los trazos dejan de ser oscuros (Crece
  rápido #A3D016, En su punto alto #FF9A3C); los chips llevan fondo teñido oscuro y texto claro del mismo tono.

## 3. Tipografía

Dos familias, las dos sans. Sin serif y sin monoespaciada en la interfaz (la mono solo para código real, por
ejemplo un snippet de conexión MCP).

- **Display: Bricolage Grotesque** (600; 700 solo en la marca). Títulos y números grandes. Tracking −0.02 a −0.04em,
  interlineado 1.0–1.1. Paquete: `@fontsource-variable/bricolage-grotesque`.
- **UI y texto: Geist** (400, 500, 600). Todo lo demás. Paquete: `@fontsource-variable/geist`.
- **Cifras tabulares siempre** (`font-variant-numeric: tabular-nums`) para que las columnas y los contadores no bailen.

| Uso                               | Familia   | Tamaño / interlineado               | Peso    | Tracking        |
| --------------------------------- | --------- | ----------------------------------- | ------- | --------------- |
| H1 de vista                       | Bricolage | `clamp(2.25rem, 4vw, 3.5rem)` / 1.0 | 600     | −0.04em         |
| Tema seleccionado (panel)         | Bricolage | 30px / 1.08                         | 600     | −0.03em         |
| Título de tarjeta                 | Bricolage | 20–22px / 1.2                       | 600     | −0.02em         |
| Número grande (score, contadores) | Bricolage | 36–38px / 1.0                       | 600     | −0.03 a −0.04em |
| Número de baldosa                 | Bricolage | 20–28px / 1.1                       | 600     | −0.02em         |
| Frase destacada                   | Geist     | 17–18px / 1.55                      | 400     | 0               |
| Texto base                        | Geist     | 15px / 1.5                          | 400–500 | 0               |
| Secundario, celdas                | Geist     | 14px / 1.5                          | 400–500 | 0               |
| Chips, ejes, metadatos            | Geist     | 12–13px / 1.4                       | 500–600 | 0               |

- Siempre en minúscula de oración ("Para quién importa"), nunca en mayúsculas con tracking.
- Títulos de dos líneas como máximo; ancho de lectura de párrafo ≤ 720px (~65 caracteres).
- **Prohibidas:** Inter, Roboto, Arial, Open Sans, cualquier serif, y la monoespaciada como "voz técnica".

## 4. Componentes

Base: **shadcn-vue** (sobre Reka UI), restyled con los tokens de §11. Iconos: `@lucide/vue` (stack fijado en
`CLAUDE.md` §9), trazo 1.75–2, 16/20px, color Tinta suave; solo cuando un icono dice algo que el texto no dice.

- **Tarjeta:** blanca sobre el lienzo, radio 20px, padding 20–24px, **sin borde y sin sombra**: la separación es el
  cambio de tono. Las baldosas internas: #F6F7F8, radio 14px.
- **Botón primario:** fondo Tinta, texto blanco, radio 12px, alto ≥ 46px, peso 600. Hover #2A2E35; active
  `scale(0.98)`. Nombre del botón = la acción ("Generar brief"). Un primario por panel.
- **Botón secundario:** fondo #F2F3F5, texto Tinta; hover #E8EAED. Sin contornos.
- **Segmented control** (orden): pista #E6E8EB (o #F2F3F5 dentro de una tarjeta), radio 12px, padding 4px;
  segmento activo blanco, peso 600; inactivo transparente, Etiqueta. Alto del segmento ≥ 36px dentro de una pista de 44px.
- **Navegación:** barra plana, sin cristal ni píldora flotante: marca a la izquierda, tres vistas (Radar · Explorar
  · Crear) con icono Lucide de 16px y texto, el buscador ⌘K y, a la derecha, el estado de datos ("Actualizado 17/10,
  19:09 UTC · 90 fuentes") y, en el Radar, el rótulo fijo "Últimos 7 días" (el único periodo que se calcula). Vista activa: fondo blanco, radio 10px.
- **Buscador ⌘K:** botón blanco (radio 12px, alto 44px) con lupa, "Buscar tema o pieza" en Apagado y la tecla ⌘K en
  una baldosa #F2F3F5. Abre una paleta de comandos (temas, piezas y fuentes).
- **Chip de etapa:** píldora, fondo y texto según §2, punto de 8px con el relleno (o trazo discontinuo en "Sin
  etapa"). Siempre con texto, nunca solo color.
- **Chip de recomendación:** radio 8–10px, peso 600. "Publicar ya" en Lima señal; "Darle tu enfoque" y "Guardar para después" en
  neutro; "Ya está muy contado" en negativo.
- **Badge de outlier:** "6,1×" en Lima señal con texto Tinta (Explorar, lista de evidencias; outliers primero).
- **Badge de evidencia:** "Observado" · "Estimado" · "Preliminar" en neutro, siempre visible junto al dato.
- **Anillo de score:** 112px, trazo 9px, Tinta sobre Pista, número Bricolage 38px en el centro y "de 100" debajo.
- **Barra de métrica:** alto 6px, radio completo, Pista + relleno (Tinta; Saturación en naranja). Etiqueta a la
  izquierda (120px), valor a la derecha con banda cuando aplica ("Alto · 82").
- **Barra apilada "Para quién importa":** alto 12px, radio completo, 3px entre segmentos; debajo, tres cifras
  grandes con su leyenda y una frase de lectura.
- **"Qué no sabemos":** retirado de toda la UI el 18/10 (Radar, Explorar, expediente, brief y Rad). Un dato
  ausente se sigue diciendo donde está ("no disponible"), p. ej. la cobertura en Latinoamérica en la cabecera del expediente.
- **Contador-filtro:** baldosa blanca radio 16px, cifra Bricolage 32px y debajo la etiqueta con su muestra de color
  ("Todos", "Publicar ya", "Crece rápido", "Empiezan a crecer"). El grupo es de selección **única** (`role="radiogroup"`,
  «Filtrar por»; cada baldosa `role="radio"` con `aria-checked`) y escribe el mismo estado de la URL que el resto de
  filtros. La primera baldosa, **«Todos»**, cuenta todos los temas de la ejecución y su muestra es un círculo hueco
  (anillo interior de 1,5px en Apagado); está marcada cuando no hay filtros ni resaltados, y pulsarla quita filtros y
  resaltados de Rad (sustituye al antiguo botón «Restablecer vista», que aparecía al filtrar y movía la fila).
  **Activa:** relleno de Tinta, cifra en blanco, etiqueta en gris claro (#D5D8DD, `--on-ink-muted`) y la muestra
  visible (el anillo de «Todos» pasa a ese gris). Sin anillo: se confundía con el foco del teclado. Inactiva, al
  pasar el cursor, #E8EAED (`secondary-hover`). Sin textos de ayuda debajo. Cada cifra es el **total** (no cambia al
  filtrar): pulsar otra baldosa la sustituye y pulsar la activa la quita (vuelve a «Todos»).
- **Tooltip / tarjeta flotante del radar:** blanca, radio 14px, la única con sombra (§5). Chip de etapa, tema,
  "Oportunidad 79 · ↑ +80 %".
- **Tabla de ranking:** filas de 54–56px con línea #EEF0F2; hover #F6F7F8; seleccionada en lavado de señal y puesto
  en negrita. Columnas: Puesto · Tema · Etapa · 6 días · Aceleración · Oportunidad (barra + cifra). Muestra 10 filas
  y "Ver los 38 temas" despliega el resto.
- **Mini barras de 6 días:** seis barras de 8px por tema con las piezas nuevas de cada periodo de 24 h
  (`/timeline`); ventana anterior en #C9CED6, actual en Tinta, un periodo sin piezas como trazo de 2px en #D5D9DF. Escala común
  a todas las filas (5 piezas/día llenan la barra) para poder compararlas; `aria-label` con los valores.
- **Panel lateral:** tarjeta blanca a la derecha (`flex: 1 1 360px`), `position: sticky; top: 16px`, visible
  mientras se baja por el ranking. Sin selección muestra «Esta semana» (Radar: los temas de «Publicar ya», una línea
  hacia Explorar) o «Dónde está funcionando» (Explorar). Con selección muestra la vista previa del tema o de la pieza,
  con "← Esta semana" / "← Resumen" para volver; la vista previa ocupa todo el alto del panel y sus botones van
  siempre al fondo. Cambia con fundido y 6px de subida.
- **Vista previa del tema:** chip de etapa, tema (Bricolage 28px), "Observado · confianza media · 8 fuentes", anillo
  de 104px con el puesto y el chip de recomendación, `recommendation_reason`, el inicio de "Por qué importa" (3
  líneas) y tres baldosas (Aceleración · Encaje · Outliers). Primario "Ver expediente →"; secundario "Generar brief".
- **Expediente:** "Cómo se compone" junto al anillo (cada componente de `score_breakdown` con barra, cifra y peso),
  las dos ventanas de la evolución lado a lado, "Por qué importa" completo, criterios de encaje con chips de las
  fuentes que citan (al pulsar uno se resaltan sus piezas, las demás bajan a 0.4 y la página baja hasta ellas),
  evidencia en una lista con outliers primero y la barra **"Rendimiento frente a su canal"** (marcas en 1× y 3×, escala
  hasta 6×) y "Para quién importa" en la cabecera de la evidencia.
- **Carga:** skeletons con la forma exacta del contenido (#ECEEF1 → #F2F3F5, 1.6s). Nada de spinners circulares.
- **Vacío:** si hay menos oportunidades que las esperadas, se muestran las que hay y una frase que explica por qué
  ("Hay 7 temas analizados esta semana"). Nunca se rellena.
- **Error:** inline, en la tarjeta afectada, con qué falló y qué sigue funcionando.
- **Foco:** anillo de 2px en Tinta con 2px de separación, siempre visible al navegar con teclado.

**Radar y agente (Rad)**

El agente se llama **Rad** y vive en Radar, Explorar y el expediente. En Crear no hay barra de pregunta: Rad solo
aparece para firmar el brief y mientras lo redacta (§7, «Crear: Rad redactando»). Sus pantallas y su movimiento se
decidieron en los artboards E y «Rad» del canvas (plan `fe-radar-agent`).

- **Filtros:** los contadores-filtro de la cabecera sustituyen a la fila de filtros de D. «Crece rápido» y
  «Empiezan a crecer» escriben `lifecycle`; «Publicar ya» escribe `recommendation=publish_now`; «Todos» los quita. La leyenda de etapas pasa
  a la cabecera de la tarjeta del radar y también filtra (18/10): cada chip es un botón (`aria-pressed`) que escribe
  `lifecycle` con la misma selección única que los contadores, activo con el anillo de Tinta de 2px. Es la vía para
  las etapas sin contador (En su punto alto, Ya muy cubierto, Sin tendencia clara). "Poca cobertura en Latinoamérica" sale de la vista mientras
  `latam_gap` venga `null` en casi todos los temas; el agente puede seguir aplicándolo (`RadarPatch.gap`). Con algún
  filtro activo, el H1 dice "3 de 38 temas" y la baldosa «Todos» se desmarca: pulsarla restablece la vista (también
  la usa Rad: lleva el ancla `reset`). Si la vista es justo la que dejó Rad, junto a las baldosas va la frase
  "Filtros puestos por Rad".
- **Barra de pregunta:** fija abajo y centrada (`position: fixed`, ancho máximo 840px), tarjeta blanca de radio 20px
  con la sombra flotante (§5), porque flota sobre la página: la conversación no reserva espacio y el final de la
  página solo deja sitio para la barra. Arriba, una cabecera: el botón «−» «Minimizar Rad» (32px, Lucide `Minus`,
  tooltip «Minimizar») · «Rad» (13px, 600, Tinta suave) y, con conversación, "Nueva conversación" a la derecha. Debajo,
  la marca de Rad, el campo (#F2F3F5, radio 12px, alto 48px, placeholder "Pregúntale a Rad: …" en Apagado) y el
  primario "Preguntar", que pasa a secundario "Detener" mientras Rad trabaja. El «−» nunca va dentro del campo:
  pulsarlo contaría como entrar en la barra y asomarían las sugerencias. Debajo, en 13px Apagado: "Rad lee las mismas oportunidades que ves y usa los mismos controles". En
  reposo, encima del campo, 3 preguntas sugeridas según el contexto (botones #F2F3F5, radio 10px, alto 40px):
  generales en el Radar, del tema con un tema abierto, de búsqueda en Explorar. Con la conversación en marcha solo
  quedan las del tema.
- **Rad reducido** (botón «−»): la barra se encoge hacia abajo a la derecha y queda el ojo de Rad flotando (56px,
  sombra flotante, rótulo «Pregúntale a Rad» al pasar el ratón). Sigue vivo: se abre en radar mientras trabaja y la
  presencia sigue actuando en la página. Si termina una respuesta con la barra reducida, un punto Lima de 14px en la
  esquina del ojo lo avisa («Rad respondió») hasta que se abre. Al abrirlo vuelve la barra con la conversación.
  Sin conversación, la barra aparece abierta, lista para preguntar. Al reducir, el ojo vuela en línea recta de su
  sitio en la barra hasta la esquina (460ms, ease-out, sin pausas ni rebotes: se probó un salto en arco el 18/10 y se
  descartó por la pausa en lo alto) mientras la barra se funde y se encoge hacia allí; al abrir, vuelve igual a la
  barra, que aparece con un fundido. Al aterrizar parpadea. Solo `transform` y `opacity`.
- **Rad vivo en reposo:** parpadea cada 3–7 s (a veces dos veces; uno de «hola» al cargar) y, si el cursor lleva
  2,5 s quieto, mira un momento (1,3 s) a otro punto de la página y vuelve. Reducido, además, cada 25–45 s (nunca
  al cargar ni al reducir) se abre en radar, su haz da una sola pasada y vuelve a ser un ojo que parpadea, con la
  misma transformación que al trabajar; el cursor o el foco encima la cancelan y vuelve a ojo sin pausas, y no
  parpadea a mitad de la pasada. Es la única excepción a «nada de bucles» (§7): es su personaje, no un dato. Se para
  mientras trabaja, con la pestaña oculta y con movimiento reducido.
- **Marca de Rad** (opción C del artboard «Rad»): cuadrado Tinta de 40px y radio 11px con un ojo Lima. En reposo es
  un ojo que mira el cursor (de reojo si está cerca, hasta el borde si está lejos; al frente con movimiento
  reducido); mientras trabaja se abre en un radar (dos anillos) con el iris quieto en el centro, y su haz da una
  sola pasada por cada paso de datos; al terminar vuelve a ser un ojo y parpadea una vez. Sin bucles, salvo en Crear:
  mientras redacta un brief el haz gira sin parar (§7).
- **Transcripción del agente** (dentro de la barra, encima del campo; alto máximo 46vh con scroll):
  - la pregunta en Bricolage 19px;
  - los pasos: hecho = check en Tinta suave; en curso = punto Tinta de 9px y peso 600. Cada paso lleva su etiqueta:
    **Datos** (#F0F1F3) si lee o **Vista** (Lima) si mueve la página;
  - la respuesta en Geist 16px / 1.55, Tinta de lectura, ancho ≤ 720px;
  - al terminar: "Citadas" (chips #F2F3F5 con el punto de etapa y la cifra de oportunidad; seleccionan la
    oportunidad) y dos enlaces: "Copiar enlace a esta vista" y "Hacer esta pregunta desde
    un asistente (MCP)" (copia la pregunta y abre `docs/mcp.md`; nombrará un cliente cuando haya uno probado). Los
    pasos se pliegan en una línea subrayada ("Hizo 6 pasos: 3 de datos y 3 en la vista") que los vuelve a abrir;
  - una conversación: los turnos anteriores quedan plegados encima del actual y "Nueva conversación" los borra.
- **Respuesta plegada** (A, 18/10): la barra abierta tapaba lo que Rad acababa de señalar. Al terminar bien una
  respuesta, la transcripción se pliega en una fila encima del campo (#F6F7F8, radio 14px, 10px 12px): punto Lima de
  9px con el trazo de «Crece rápido», «Rad respondió» (600), la pregunta en Apagado cortada a una línea y «· 3 temas
  citados» si cita alguno. A la derecha, «Ver respuesta» ⌃ (blanco, radio 10px, alto 36px), que la abre y pasa a
  «Ocultar respuesta» ⌄. Mientras Rad trabaja la transcripción va abierta; tras un error o «Detener» no se pliega.
  Elegir un tema citado también la pliega. Al plegar, la barra se encoge sin animación y la fila entra con fundido y
  4px de subida (300ms); al abrir, igual la transcripción.
- **Vistazo** (D, 18/10): pasar el cursor o el foco por un chip de «Citadas» deja ver la página detrás. La barra
  pierde fondo y sombra y queda un contorno interior de 1px rgb(18 20 24 / 0.16) (la única caja con contorno, y solo
  mientras dura; sin cristal ni blur). Todo baja a opacidad 0.1 (el campo, a 0.35) salvo los chips: blancos con la
  sombra flotante, el mirado con contorno de Tinta de 2px y los demás a 0.55. 150ms ease-out. En el Radar, su burbuja
  y su fila se resaltan como con el hover, sin tocar la URL ni la selección. Termina al salir del chip, con Escape o al
  pulsarlo.
- **Presencia del agente:** un punto Lima de 16px con anillo de Tinta de 2px y la sombra flotante, más un rótulo en
  píldora Tinta (radio 10px, texto blanco 13px/600) con el paso en curso ("Pulsando «Poca cobertura en Latinoamérica»"). Al actuar
  sobre una sección o un control, la rodea un **anillo de foco** de 2px en Tinta, separado 5–6px y con el radio del
  objetivo más 6px. Sobre una burbuja no hay anillo de foco: basta la selección. Al pulsar algo deja una onda de
  Tinta. Para cambiar de pantalla, la presencia pulsa el control que lleva allí ("Ver expediente →" de la vista
  previa o "Explorar" en la navegación) y, en la pantalla nueva, va a la sección que Rad nombra (composición del
  score, evolución, encaje o evidencia; `limits`, de antes, lleva a "Por qué importa") o a la tabla de piezas con
  la búsqueda puesta.

## 5. Layout, espaciado y elevación

- Contenedor máximo **1440px**, gutter 32px (16px en móvil). Base de 4px; huecos de 16px entre tarjetas, 8px entre
  baldosas, 20px dentro del panel de detalle.
- **Radar (Discover):** cabecera (H1 + frase a la izquierda, contadores-filtro a la derecha) → fila principal: a
  la izquierda (`flex: 999 1 720px`) el radar **o** el ranking, según una pestaña (18/10: son la misma lista en dos
  formas), con su nota al pie; a la derecha el panel lateral (`flex: 1 1 360px`, sticky) → barra de pregunta, fija abajo (`position: fixed; bottom: 16px`, fuera del flujo). "Para quién
  importa" y "Por qué importa" completos viven en el expediente, no en el Radar.
  - **Sin scroll en escritorio (≥ 1024 px, 18/10):** la vista ocupa el alto entero de la ventana, con Rad abierto o
    reducido: la barra flota encima y abrirla no encoge la vista. Radar, ranking y panel llenan la fila y desplazan su
    contenido dentro. El Ranking pagina de 10 en
    10 y abre la página del tema elegido. Con una ventana muy baja, la fila guarda 440 px y la página vuelve a hacer
    scroll. En móvil la página hace scroll como siempre.
  - **Radar con los 25 primeros (18/10):** sin filtros, solo los 25 primeros por oportunidad; con todos, «Poca
    señal» se llena de ruido. Un filtro añade todo lo que lo cumple, y la selección y los resaltados de Rad siempre
    salen. Al pie, «Los 25 primeros por oportunidad. Ver los N» (y vuelta).
  - **Pestañas Radar · Ranking:** control segmentado en la cabecera de la tarjeta, las dos del mismo tamaño, cada una
    con icono, nombre y lo que enseña («Crecimiento frente a encaje» · «Ordenados por oportunidad»). Radar por
    defecto; `?tab=ranking` en la URL. Filtros, selección y panel se mantienen al cambiar; un orden de Rad abre el
    Ranking. El Ranking ocupa todo el ancho: Puesto · Tema (punto de etapa) · 6 días · Aceleración (con las piezas de
    cada ventana debajo) · Recomendación (chip con el motivo en el tooltip) · Oportunidad.
- **Explorar sin tema:** cabecera (H1 «Lo que está funcionando» + contadores-filtro: Outliers y una baldosa por
  plataforma con métricas y piezas en el análisis servido —YouTube, Hacker News, TikTok, Reddit, Instagram—, de más a
  menos piezas; RSS se muestra sin filtrar porque no tiene métricas) → a la izquierda la tabla de piezas, ordenada por rendimiento
  frente a su canal → a la derecha el panel lateral («Dónde está funcionando» o el detalle de la pieza). Sin gráfico:
  la dispersión por fecha se descartó el 17/10 porque no respondía nada que la tabla no diga.
- **Expediente (`/explore/:id`):** cabecera (tema, recomendación y motivo; a la derecha el anillo con "Cómo se
  calcula", que abre un popover con el desglose del score) → por qué importa, a todo el ancho → evolución → encaje →
  evidencia.
- **Crear (`/create`)**, aprobado el 18/10 en el canvas
  [30X Signal — Crear v2](https://claude.ai/artifact/2mZfTjdXVfrSSQPMkefZF2) (privado; artboards A, B1 y C1):
  - **Sin tema:** «¿De qué conviene escribir esta semana?». Arriba, cada tema de «Publicar ya» en una tarjeta
    (por qué importa, oportunidad, aceleración, fuentes y las piezas con las que escribirá Rad) con el primario
    «Crear brief de este tema». Debajo, «O escribe de otro tema»: todos los temas, con buscador en la propia lista y
    columnas con nombre (Etapa · Tema · Recomendación · Oportunidad). Cada fila lleva su acción «Crear brief →»,
    que pasa a primario al pasar el ratón o con foco. Sin temas en «Publicar ya», solo la lista, y se dice. Desde
    Crear, elegir un tema en ⌘K abre su brief, no el expediente.
  - **Con tema (`?opportunity=`):** una sola columna (máx. 880px): cabecera compacta («‹ Otro tema», «Ver
    expediente», etapa, recomendación, tema y su línea de estado) y una tarjeta que cambia de estado sin moverse:
    1. **La frase:** «Un [post] en [LinkedIn] para [educar].» Cada hueco es un botón con lavado lima que abre sus
       opciones debajo. La frase no fija un público: el brief no es solo para directivos de Latinoamérica. Debajo,
       «Con qué lo escribirá» (las tres piezas que más pesan) y el primario «Generar brief».
    2. **Rad redactando** (§7).
    3. **El brief:** gancho, ángulo, estructura, puntos clave con chips a sus fuentes, por qué encaja, «Qué no
       sabemos» y el modelo. Su cabecera queda fija al hacer scroll: «Brief listo», «Cambiar enfoque», «Copiar
       enlace» y el primario «Copiar brief»; al copiar sale un aviso abajo.
  - Las opciones van en la URL; un enlace con las cuatro abre su brief (la API lo devuelve cacheado). Sin texto
    libre: ningún texto de la persona llega al LLM.
- La cabecera y el ranking reflejan los filtros: con filtro, el H1 dice "3 de 9 temas", la frase dice qué filtro
  hay y el ranking muestra solo lo que entra, conservando el puesto global. Los contadores siguen mostrando los totales
  y marcan el filtro activo con su anillo.
- **Radios:** 20px tarjetas · 16px contadores · 14px baldosas, gráfico y tooltip · 12px botones y pistas · 9–10px
  segmentos y enlaces de navegación · 8px chips de acción · completo en chips de estado y barras.
- **Elevación:** nada en reposo lleva sombra. Solo lo que flota: tooltip del radar, popovers y diálogos
  (`0 14px 32px -10px rgba(18, 20, 24, 0.22), 0 2px 6px rgba(18, 20, 24, 0.06)`). Los diálogos, sobre un velo
  rgba(18, 20, 24, 0.4).
- **Líneas:** solo donde son dato (ejes y líneas medias del radar) o tabla (filas del ranking). En el resto, tono y
  espacio.

## 6. Responsive

- **< 768px:** todo a una columna (el panel de detalle baja bajo el radar; la fila bento se apila). La navegación va
  sola en una fila que se desliza con el dedo (28/11, propuesta B): la vista actual se centra y un degradado de 24px
  en el borde avisa de que quedan entradas. Los controles hacen wrap; la marca y el periodo quedan arriba. La barra de pregunta ocupa todo el ancho con el
  gutter de 16px, y las preguntas sugeridas hacen wrap.
- La página nunca hace scroll horizontal. El ranking sí puede, **dentro de su tarjeta** (`overflow-x: auto`, ancho
  mínimo 780px), como cualquier tabla ancha.
- El radar mantiene 16:9 con un alto mínimo de 300px; en móvil las etiquetas de burbuja se ocultan y queda la
  tarjeta flotante de la selección.
- Títulos con `clamp()`; texto nunca por debajo de 14px (12px solo en lecturas de ejes).
- Objetivos táctiles ≥ 44px. Altura completa con `min-h-[100dvh]`, nunca `h-screen`.

## 7. Movimiento

**Regla de efectos (de `frontend.md`):** como mucho un efecto llamativo por vista, y nunca tapa los datos. En el
Radar ese efecto es el **escaneo**; todo lo demás es discreto y sigue a la acción del usuario. **Excepción:** mientras
el agente actúa, el efecto es su presencia, y el barrido solo vuelve a pasar cuando el agente lee datos.

**Curvas y tiempos**

- UI: `cubic-bezier(0.16, 1, 0.3, 1)` (ease-out). Rebote solo en la aparición de burbujas: `cubic-bezier(0.34, 1.4, 0.64, 1)`.
  Barrido: lineal.
- 150ms hover · 200–320ms selección y desplazamientos · 420ms barras · 480ms aparición de burbuja · 1100ms ping ·
  1800ms barrido.

**Radar**

- **Barrido al cargar y cuando Rad empieza a leer datos:** un haz pivota en la esquina "Prioridad" (de 170° a 290°, 1.8s,
  0.2s de retardo) con una estela del lavado de señal. Cada burbuja aparece (escala 0.2 → 1 con rebote) cuando el
  haz cruza su ángulo, así que se "detecta" como en un radar.
- **Ping al seleccionar:** tres ondas del trazo de la etapa, 1.1s, escaladas ×4.6, separadas 160ms. No hay
  selección por defecto: el ping solo sale cuando la persona (o el agente) elige un tema.
- **Latido con significado:** solo laten los temas que crecen, y la frecuencia codifica la aceleración. La nota al
  pie lo dice ("las burbujas que laten están creciendo").

  | Aceleración                 | Periodo del latido |
  | --------------------------- | ------------------ |
  | ≥ 1.0 (+100 %)              | 1.4s               |
  | ≥ 0.5                       | 2.0s               |
  | > 0.2                       | 2.8s               |
  | > 0                         | 3.6s               |
  | ≤ 0, sin dato o "Sin etapa" | estática           |

- **Selección:** la mira y las lecturas de los ejes se deslizan a la nueva burbuja (320ms) y el panel lateral pasa a
  la vista previa (fundido, 280ms). La tarjeta flotante sigue al cursor, no a la selección.
- **Hover enlazado:** fila del ranking ↔ burbuja del radar se resaltan mutuamente.
- Burbuja: hover `scale(1.12)`, active `scale(0.94)`.

**Panel y listas**

- El anillo de score se dibuja al cargar (1.1s) y la cifra cuenta hasta el nuevo valor al cambiar de selección (450ms).
- Barras de métrica y de audiencia crecen hasta su valor (420ms); textos del panel con fundido y 4px de subida (300ms).
- Ranking: entrada escalonada de 40ms por fila y barras de score que crecen.
- **Entre páginas (29/11, propuesta A):** la vista nueva se funde en 220ms; la anterior se va sin animación. Las tarjetas
  de Esta semana y las semanas del Calendario entran como las filas del ranking (6px de subida, 40ms entre una y otra).
- **Pestaña activa:** el fondo es una sola píldora que se desliza de una pestaña a otra (240ms) en el menú, el
  Calendario y la Evidencia. Las pestañas Radar · Ranking no: cada una monta su propia copia.
- **Desplegables:** la fila del Calendario, la evidencia y los días de una tarjeta de la semana, y los criterios de
  encaje crecen hasta su alto y se funden (240ms).
- **Estados vacíos (29/11, propuesta B):** Rad (64px) baja la vista hacia el botón, y debajo van qué falta, el camino
  en tres pasos y una sola acción. En Calendario y Briefs.

**Crear: Rad redactando** (el efecto llamativo de Crear; artboard C1, 18/10)

- La API devuelve el brief entero en unos 15 s y no informa de su progreso. Las etapas son las del backend, en orden,
  con tiempos estimados: leer la evidencia → redactar → comprobar las citas. La última espera a la respuesta. Sin
  porcentajes ni contadores inventados.
- **Composición:** Rad grande (96px) y centrado arriba, con el título de la etapa y la frase debajo; las tres piezas
  en fila (una columna en móvil). La tarjeta reserva desde el principio el alto del borrador y sube a la vista.
- **Leer:** Rad mira cada pieza. La tarjeta sube 6px, un rotulador lima subraya su título línea a línea (650ms) y
  una píldora con el nombre de la fuente vuela hasta Rad. Unos 1,1s por pieza.
- **Redactar:** Rad absorbe las piezas (vuelan hasta él, escalonadas 60ms, 620ms) y se abre en radar. Su haz gira
  sin parar (1,6s por vuelta) hasta que llega la respuesta: es la otra excepción a «sin bucles», porque codifica que
  Rad sigue trabajando en una espera que no da progreso. En el sitio de las piezas nace el bloque Gancho · Ángulo ·
  Puntos clave: sus huesos se entintan de izquierda a derecha y después laten como cualquier skeleton (§4). Nunca
  se escribe texto antes de tenerlo: llega con la respuesta.
- **Comprobar:** las citas, con el nombre real de cada fuente, pasan a lima una a una.
- **Al llegar la respuesta:** un cierre corto (las citas que faltan en lima, «Brief listo», Rad parpadea) y entra el
  brief escalonado 80ms. Una respuesta cacheada, que llega en menos de un segundo, no muestra la animación.
- **Movimiento reducido:** sin subrayado, vuelos, latido de los huesos ni giro del haz; el título de la etapa cambia
  y el brief aparece al llegar.

**Agente**

- **Primero llega, después actúa.** La presencia viaja hasta el objetivo (680ms, ease-out) y la acción se aplica al
  llegar: el filtro se activa, la burbuja se selecciona y hace ping, el radar se atenúa. Cada paso dura unos 1,6s.
- El anillo de foco se desplaza con la presencia (600ms) y se funde (240ms) cuando el objetivo es una burbuja.
- Si el objetivo no está a la vista, la página hace scroll suave hasta dejarlo centrado por encima de la barra de
  pregunta. Solo se desplaza la ventana de la app.
- Filtros y resaltados **atenúan, no ocultan**: lo que no entra baja a opacidad 0.16 en 320ms, sin etiqueta ni
  latido, para que el radar no pierda contexto. Lo resaltado nunca se atenúa, aunque no entre en el filtro.
- Los pasos entran con fundido y 4px de subida (300ms). La respuesta aparece palabra a palabra (unos 45ms por
  palabra) y los bloques del final, escalonados 80ms.
- Sin spinners ni puntos de "escribiendo" que parpadean: el estado lo dicen el paso en curso y la presencia.
- **`prefers-reduced-motion`:** la presencia salta sin viajar, los pasos duran 0,7s y la respuesta aparece entera.

**Implementación**

- El latido es nativo de ECharts: serie `effectScatter` con `rippleEffect.period` calculado desde `acceleration` y
  `brushType: 'stroke'`. El ping, un `effectScatter` temporal o `graphic`. El barrido, una capa CSS sobre el canvas.
- Fuera del gráfico, `<Transition>` / `<TransitionGroup>` y CSS; `motion-v` solo si no alcanza.
- Solo `transform` y `opacity` (barras con `scaleX` y `transform-origin: left`). Nada de animar `top`, `left`,
  `width` o `height` en producción.
  Única excepción: los desplegables (`CollapsePanel.vue`) animan `grid-template-rows`, porque el contenido de debajo tiene
  que bajar con ellos. La píldora de la pestaña activa se coloca sin animar y se desliza con `transform`.
- Presencia del agente: una capa `position: absolute` sobre la raíz de la vista que se mueve con
  `transform: translate()`, con coordenadas medidas desde los elementos marcados como objetivo. El anillo de foco se
  coloca con `transform` sobre una caja del tamaño del objetivo. El prototipo E anima `left`, `top`, `width` y
  `height`: no copiarlo. Las acciones del agente cambian el estado de la URL (`useRadarQuery`), igual que los
  controles.
- **`prefers-reduced-motion: reduce`:** sin barrido, ping, latido ni entradas; los datos aparecen al instante. Se
  mantiene el feedback de hover y active.
- Nada de bucles infinitos fuera del latido, de la vida en reposo de Rad (§4: parpadeos, miradas y, reducido, una
  pasada del haz de vez en cuando) y de su haz mientras redacta un brief («Crear: Rad redactando»). Nada de puntos "live" que parpadean.

## 8. Gráficos (ECharts + `vue-echarts`)

Única librería de charts. Ningún gráfico decorativo: si no responde una pregunta del usuario, no va.

- **Radar de oportunidades (bubble):** X = `audience_fit_score` (0–100) · Y = `momentum_score` (0–100) · tamaño =
  `evidence_strength` (normalizado; `18 + 0.34·s` px) · color = `lifecycle` (relleno de §2, borde blanco de 2px;
  "Sin etapa" hueco con trazo discontinuo). Seleccionada: +6px y anillo de Tinta de 2px separado por 2px de blanco.
- Líneas medias en 50/50 (#E2E5E9) que forman cuatro cuadrantes con nombre: **Prioridad** (arriba a la derecha, con
  lavado de señal, en Tinta 600) · Momentum sin encaje · Encaje sin momentum · Poca señal (en Apagado).
- Sin selección por defecto: sin mira ni lecturas hasta que se elige un tema. Los temas de «Publicar ya» llevan su
  nombre junto a la burbuja.
- Mira de la selección: líneas de Tinta al 28 % hasta los ejes y dos lecturas en píldora de Tinta con texto blanco
  (momentum a la izquierda, encaje abajo).
- Filtrada o resaltada: la burbuja que no entra baja a opacidad 0.16 y pierde etiqueta y latido. La seleccionada
  nunca se atenúa.
- **Timeline (expediente):** barras HTML por periodo (seis barras no necesitan ECharts); ventana actual en Tinta,
  ventana anterior en #C9CED6, periodo sin piezas como trazo en #D5D9DF, con su badge de evidencia. Los puntos de `/timeline` son periodos de 24 h que terminan a la hora de `last_updated`, no días de
  calendario, y se rotulan así.
- **Tipografía en ECharts:** `textStyle.fontFamily = 'Geist'`, 12–13px, color Apagado. Sin títulos ni leyendas
  internas de ECharts: la leyenda es HTML (chips de etapa) para que sea accesible.
- Cada gráfico tiene una alternativa textual (el ranking es la del radar).

## 9. Texto y datos en pantalla

- UI en español; código en inglés. Frase corta y concreta, sin clichés ("potencia", "revoluciona", "sin fricción").
- Formato: decimales con coma ("6,1×"), espacio antes de % ("+80 %"), flechas ↑ ↓ → para la aceleración, fechas
  "17/10, 02:50 UTC".
- **Etiquetas fijas:** Empieza a crecer · Crece rápido · En su punto alto · Ya muy cubierto · Sin tendencia clara | Publicar ya ·
  Darle tu enfoque · Guardar para después · Ya está muy contado | Observado · Estimado · Preliminar | confianza alta · media · baja | Datos · Vista (pasos
  del agente).
- **Para cualquier negocio** (28/11): las recomendaciones dicen qué hacer («Darle tu enfoque» y «Guardar para después»
  sustituyen a «Buscar ángulo» y «Esperar un caso real»), y la UI habla de «tu marca» y «tu audiencia», nunca de 30X. Los textos
  que escribe el servidor se neutralizan al leerlos (`frontend/src/lib/brandNeutral.ts`) hasta que cada marca tenga su propio análisis.
- **Lectura sencilla y una sola puerta** (28/11, propuestas B3 y D1): cada tema abre con una frase que dice qué hacer
  («Publícalo esta semana, aunque es pronto para saber si durará»), luego el tema y una línea con lo medido (ritmo,
  fuentes, piezas que rinden 3× o más, cobertura en Latinoamérica). Las compone el frontend (`frontend/src/lib/plainReading.ts`)
  solo con campos que calcula Python, siguiendo la misma regla que eligió la recomendación. Debajo, la «Idea de post · sugerida por IA» (`post_idea`, del LLM), en una caja lima que no
  aparece si no hay idea. Va en la semana, en el panel del Radar y en la cabecera del expediente; «Por qué importa»
  completo queda en el expediente. Esta semana es la única puerta para escribir: el «+» desaparece, cada tarjeta lleva
  «Preparar brief» y debajo «¿Prefieres escribir de otro tema?» busca entre el resto. El brief se prepara en un panel
  lateral (`?brief_topic=`) sin salir de la semana; `/create` solo abre briefs guardados o enlaces a un tema.
- **Texto del agente:** cada paso dice qué hace con un verbo ("Pulsando «Poca cobertura en Latinoamérica»", "Mostrando la
  evidencia de…"). La respuesta nombra el tema primero, da las cifras con su formato (↑ +80 %, "Alto · 82") y cita las
  oportunidades en las que se apoya. Si un dato falta, dice "no disponible".
  Una ejecución grabada o guionizada lleva el chip "Ejecución de ejemplo", igual que los datos de ejemplo.
- **Banda de encaje:** Alto ≥ 67 · Medio ≥ 34 · Bajo < 34 (umbrales iniciales, ajustables con Melkin). Se muestra la
  banda junto a la cifra, no la cifra sola.
- **Honestidad de datos** (`CLAUDE.md` §2): un dato ausente se escribe "no disponible", nunca 0 ni guion. Si hay 7
  oportunidades, se muestran 7. La confianza va aparte del score. La
  saturación se rotula "dentro de las fuentes monitoreadas" y el encaje "evaluación editorial, no una medición". El
  segmento `latam_es` se rotula "En español". Visible siempre: desde cuándo se monitorea ("Datos desde el 17/10,
  02:50 UTC").
- Cualquier dato de ejemplo lleva el chip "Datos de ejemplo".
- **Esta semana y Calendario** (propuesta C elegida el 28/11, [lienzo](https://claude.ai/artifact/SPhz4VdbFSCZZ7mrNxvPDA#artboard-SemanaEstadosC)):
  - Navegación con las 5 entradas (Radar · Esta semana · Calendario · Briefs · Tu marca) y, aparte a la
    derecha, dos atajos: «Lo que funciona» (la antigua Explorar; Rad lo resalta cuando lleva allí) y «Crear brief».
  - **El Radar es lo primero que se ve** (28/11, propuesta A): vive en `/` y es la primera entrada; el logo lleva a
    él y el login vuelve a él. «Esta semana» pasa a `/semana`, y los enlaces a `/temas` abren el Radar con sus filtros.
  - Todo lo que le pasa a un día se ve en su hueco de la franja: «Preparando brief · suele tardar 10–20 s» con una
    barra que solo se mueve mientras dura (quieta con movimiento reducido); el error del brief en el hueco, con
    «Reintentar» y «Quitar del día»; ✕ para quitar y «Deshacer» en el mismo hueco, sin diálogo.
  - Sin sesión, la franja se cambia por «Inicia sesión como miembro del equipo para planear» con su botón; las
    tarjetas siguen con su evidencia y sin «+ Calendario».
  - Con menos temas que días, la línea bajo el título lo dice sin inventar la causa («Esta semana proponemos 2
    temas; el tercer día puedes elegirlo del Radar») y los huecos que no se pueden llenar dicen «Sin tema propuesto esta
    semana» con un enlace al Radar. Con 0 temas, el título dice «Esta semana ningún tema pasa el filtro».
- **El coste de operación no aparece en la interfaz** (como mucho, un enlace discreto). Se consulta bajo demanda
  por `GET /costs` y la tool MCP `get_operating_cost` (PR #12).

## 10. Anti-patrones (prohibidos)

- Lima señal sobre la Tinta clara del tema oscuro: las superficies de Tinta con lima llevan `.ink-panel` (§2).
- Monoespaciada decorativa, etiquetas pequeñas en mayúsculas con tracking, eyebrows sobre los títulos.
- Numeración índice tipo 01 / 02 / 03 (el puesto del ranking es un dato y se escribe "1").
- Líneas finas, cajas con contorno de 1px, retículas, marcas de corte o miras decorativas (la mira del radar es dato).
- Gradientes en fondos, botones o texto. Única excepción: la estela transitoria del barrido.
- Sombras en reposo, glows, cristal / backdrop blur, navegación en píldora flotante.
- Lima señal como texto o línea fina sobre blanco.
- Morado / índigo, crema con terracota, negro puro (#000000), acentos saturados de neón.
- Emojis, Inter / Roboto / Arial, cualquier serif.
- Más de un efecto llamativo por vista; bucles infinitos que no codifican un dato; puntos "live" parpadeantes.
- El agente como chat en un cajón lateral o como pantalla de chat que sustituye al Radar; burbujas de chat; avatares;
  puntos de "escribiendo…".
- Que el agente oculte datos al filtrar (se atenúan) o actúe sin que la presencia haya llegado a su objetivo.
- Filas de tres tarjetas idénticas con icono; dashboards falsos de barras grises.
- Pantallas o paneles que solo dicen «elige algo», y un tema seleccionado por defecto en el Radar.
- Tarjetas de relleno que repiten lo que ya dice otra parte de la vista: cada bloque responde una pregunta distinta.
- Métricas inventadas, cifras redondas de relleno, 0 en lugar de "no disponible", el panel de coste.

## 11. Tokens (Tailwind v4 + shadcn-vue)

Variables CSS en `frontend/src/assets/main.css`. El bloque `@theme inline` que genera la CLI de shadcn-vue mapea las
variables base; aquí van los valores y los tokens propios. Ojo: en shadcn, `--accent` es el fondo de hover de menús,
no el acento de marca; el acento de marca es `--signal`.

- Las curvas y la sombra flotante van en `@theme`, no en `:root` + `@theme inline`: comparten nombre con su utilidad
  de Tailwind (`ease-out`, `shadow-float`), y con `var(--x)` dentro de `@theme inline` cada una quedaría definida como
  `var()` de sí misma.
- `@custom-variant dark (&:is(.dark *));`: el tema oscuro lo activa la clase `.dark` en `<html>`, no el modo del
  sistema directamente, para que los `dark:` de shadcn-vue y los tokens de `.dark` cambien siempre juntos. Los valores
  oscuros están en el bloque `.dark` de `main.css` (§2, «Tema oscuro»).

```css
@custom-variant dark (&:is(.dark *));

:root {
  --background: #f2f3f5;
  --foreground: #121418;
  --card: #ffffff;
  --card-foreground: #121418;
  --popover: #ffffff;
  --popover-foreground: #121418;
  --primary: #121418;
  --primary-foreground: #ffffff;
  --secondary: #f2f3f5;
  --secondary-foreground: #121418;
  --muted: #f6f7f8;
  --muted-foreground: #626873;
  --accent: #f2f3f5;
  --accent-foreground: #121418;
  --destructive: #b0262c;
  --border: #e6e8eb;
  --input: #e6e8eb;
  --ring: #121418;
  --radius: 0.75rem;

  --signal: #c6f432;
  --signal-foreground: #121418;
  --signal-wash: rgb(198 244 50 / 0.16);
  --ink-soft: #3d434c;
  --track: #eceef1;
  --sunken: #f6f7f8;
  --plot: #f7f8f9;
  --notice: #fff4e5;
  --notice-foreground: #8a4b00;
  --label: #4a505a; /* Etiqueta */
  --data-line: #e2e5e9; /* Línea de dato: ejes y líneas medias del radar */
  --table-line: #eef0f2; /* Línea de tabla: filas del ranking */
  --sample: #fff0dc; /* Chip "Datos de ejemplo" (texto --notice-foreground) */
  --secondary-hover: #e8eaed; /* Hover del botón secundario */
  --primary-hover: #2a2e35; /* Hover del botón primario */
  --ink-read: #22262c; /* Tinta de lectura */
  --neutral-action: #f0f1f3; /* "Darle tu enfoque" y "Guardar para después" */
  --negative-bg: #fde8e9; /* "Ya está muy contado" */
  --audience-business: #8a919c; /* Segmento Negocio de "Para quién importa" */
  --saturation: #ff9a3c; /* Barra de saturación */
  --window-previous: #c9ced6; /* Ventana anterior del timeline y de las mini barras */
  --window-empty: #d5d9df; /* Periodo sin piezas */
  --reference-mark: #8a919c; /* Marca 1× y barra de rendimiento que no es outlier */

  --lc-emerging: #3d7bff;
  --lc-emerging-bg: #e8f0ff;
  --lc-emerging-fg: #1d4fc4;
  --lc-accelerating: #b5e61d;
  --lc-accelerating-stroke: #6e8f00;
  --lc-accelerating-bg: #eef9cc;
  --lc-accelerating-fg: #3c5a00;
  --lc-peaking: #ff9a3c;
  --lc-peaking-stroke: #e07a14;
  --lc-peaking-bg: #fff0e0;
  --lc-peaking-fg: #9a4a00;
  --lc-saturated: #f0565c;
  --lc-saturated-bg: #fde8e9;
  --lc-saturated-fg: #b0262c;
  --lc-unknown: #8a919c;
  --lc-unknown-bg: #f0f1f3;
  --lc-unknown-fg: #50565f;
}

@theme {
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-pop: cubic-bezier(0.34, 1.4, 0.64, 1);
  --shadow-float:
    0 14px 32px -10px rgb(18 20 24 / 0.22), 0 2px 6px rgb(18 20 24 / 0.06);
}

@theme inline {
  --font-sans: "Geist Variable", system-ui, sans-serif;
  --font-display: "Bricolage Grotesque Variable", "Geist Variable", sans-serif;
  --font-heading: var(
    --font-display
  ); /* los títulos de shadcn-vue usan font-heading */
  --color-signal: var(--signal);
  --color-signal-foreground: var(--signal-foreground);
  --color-ink-soft: var(--ink-soft);
  --color-track: var(--track);
  --color-sunken: var(--sunken);
  --color-notice: var(--notice);
  --color-notice-foreground: var(--notice-foreground);
  --color-label: var(--label);
  --color-data-line: var(--data-line);
  --color-table-line: var(--table-line);
  --color-sample: var(--sample);
  --color-secondary-hover: var(--secondary-hover);
  --color-primary-hover: var(--primary-hover);
  --color-ink-read: var(--ink-read);
  --color-neutral-action: var(--neutral-action);
  --color-negative-bg: var(--negative-bg);
  --color-audience-business: var(--audience-business);
  --color-saturation: var(--saturation);
  --color-window-previous: var(--window-previous);
  --color-window-empty: var(--window-empty);
  --color-reference-mark: var(--reference-mark);
  --radius-card: 1.25rem;
  --radius-tile: 0.875rem;
}
```

Los colores de etapa los consume ECharts desde `frontend/src/lib/lifecycle.ts` (un mapa `lifecycle → { fill, stroke, bg, fg, label }`
que lee estas variables), para que el radar, los chips y la leyenda usen la misma fuente. Los colores de base del radar
(`--card`, `--foreground`, `--muted-foreground`) los lee `frontend/src/lib/radarChart.ts` de la misma forma. Ningún componente
escribe un color en hex: cada rol de §2 tiene su variable aquí y su clase de Tailwind (`text-label`,
`border-table-line`, `hover:bg-secondary-hover`…).
