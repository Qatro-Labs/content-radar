import type { components } from '@/types/api'

type Schemas = components['schemas']

// Textos de los tooltips: qué es cada cosa y cómo se usa, en palabras de quien decide qué
// publicar. Un solo módulo para que el vocabulario no se contradiga entre vistas.

export const RECOMMENDATION_HELP: Record<Schemas['Recommendation'], string> = {
  publish_now:
    'Le sirve a tu audiencia y conviene publicarlo esta semana. Si el crecimiento aún no está demostrado, lo dice su motivo.',
  find_angle:
    'Interesa, pero ya hay quien lo cuenta o encaja a medias. Publícalo con un ejemplo o una opinión de tu negocio.',
  wait_for_case:
    'Todavía no hay un caso real ni datos suficientes. Guárdalo y revísalo la próxima semana.',
  discard: 'Ya se ha contado mucho: mejor elige otro tema.',
}

export const GROWTH_HELP: Record<Schemas['GrowthStatus'], string> = {
  observed: 'Observado: medido en dos ventanas de 3 días, la actual y la anterior.',
  estimated:
    'Estimado: la ventana anterior no tiene piezas, así que el crecimiento es una estimación.',
  preliminary: 'Preliminar: hay muy pocas piezas; tómalo como un indicio, no como una tendencia.',
}

export const HELP = {
  // Navegación y cabecera
  navWeek: 'Los temas que te proponemos esta semana y el día en que publicas cada uno.',
  navTopics: 'Todos los temas analizados, en el radar o en lista, ordenados por oportunidad.',
  navCalendar: 'Lo que ya tiene día: próximas piezas, publicadas y exportación a tu calendario.',
  navBriefs: 'Todos los briefs del equipo, guardados con su versión.',
  navExplore:
    'Todas las piezas de todos los temas, ordenadas por cuánto rinden frente a lo normal en su canal.',
  navCreate:
    'Prepara un brief para LinkedIn, Instagram, YouTube o una newsletter a partir de un tema.',
  navBrand: 'A quién le hablas, con qué tono y qué nunca dices: el perfil de tu marca.',
  search: 'Busca un tema, una pieza o una fuente por su nombre (atajo ⌘K).',
  period: 'Ventana de tiempo que se analiza. Por ahora el Radar solo calcula los últimos 7 días.',
  lastCollection: 'Última vez que se recogieron piezas de las fuentes monitoreadas.',

  // Radar
  counterPublishNow:
    'Temas que encajan con tu audiencia y conviene publicar esta semana. En algunos el crecimiento aún no está demostrado. Pulsa para ver solo esos.',
  weekPublishNow:
    'Temas que encajan con tu audiencia y conviene publicar esta semana. En algunos el crecimiento aún no está demostrado.',
  counterAccelerating:
    'Temas con más del 50 % de piezas nuevas que los 3 días anteriores, en 3 fuentes o más. Pulsa para ver solo esos.',
  counterEmerging:
    'Temas que empiezan a crecer, en pocas fuentes y con poco contenido parecido: la ocasión de llegar antes. Pulsa para ver solo esos.',
  radar:
    'Cada burbuja es un tema. Más arriba, más crece; más a la derecha, más encaja con tu marca. El tamaño es la fuerza de la evidencia y el color, su etapa. Pulsa una burbuja para ver el tema al lado.',
  axisGrowth:
    'Crecimiento (0–100): cuántas piezas nuevas aparecen, si se aceleran y si alguna rinde muy por encima de lo normal.',
  axisFit:
    'Encaje con tu marca (0–100): evaluación editorial de si el tema le sirve a tu cliente, según el perfil de Tu marca. No es una medición.',
  quadrantPriority: 'Crece y encaja con tu marca: lo primero que hay que mirar.',
  quadrantGrowthOnly: 'Crece, pero a tu audiencia le interesa poco. Puede servir con otro ángulo.',
  quadrantFitOnly: 'Encaja con tu marca, pero no está creciendo ahora.',
  quadrantWeak: 'Ni crece ni encaja: poca señal por ahora.',
  pulse: 'Las burbujas que laten están creciendo: cuanto más rápido laten, más aceleran.',
  ranking:
    'Todos los temas ordenados por oportunidad. Pulsa una fila para ver el tema en el panel de al lado.',
  colRank: 'Posición del tema en el ranking de oportunidad.',
  colTopic: 'Nombre del tema. El punto de color es su etapa: pasa el cursor para ver cuál.',
  colRecommendation:
    'Qué conviene hacer con el tema: publicar ya, darle tu enfoque, guardarlo para después o dejarlo porque ya está muy contado. Pasa el cursor por el chip para ver el motivo.',
  colBars:
    'Piezas nuevas cada 24 h durante 6 días: en gris los 3 días anteriores, en negro los últimos 3.',
  colAcceleration:
    'Cuánto más rápido aparecen piezas en los últimos 3 días que en los 3 anteriores, ajustado por el volumen de las fuentes. Debajo, las piezas nuevas de cada ventana. Si dice «Estimado» o «Preliminar», hay pocos datos.',
  colScore:
    'Oportunidad (0–100): combina crecimiento, encaje con tu marca, número de fuentes, lo poco cubierto que está y lo fácil que es llevarlo a contenido.',
  outliers:
    'Piezas que rinden 3× o más que lo normal en su canal. Señalan qué está funcionando, no por qué.',
  backToWeek: 'Vuelve a «Esta semana» sin quitar los filtros.',
  openDossier: 'Abre el expediente completo: evolución, encaje con tu marca y toda la evidencia.',
  generateBrief: 'Prepara un brief de contenido a partir de este tema y su evidencia.',
  rad: 'Rad, el agente del Radar: pregúntale en lenguaje natural y responde moviendo la página, con los mismos filtros que usas tú y citando la evidencia.',
  minimizeRad: 'Minimizar',
  counterAll: 'Todos los temas de la semana: quita los filtros y los resaltados.',

  // Explorar
  exploreFilter:
    'Filtra las piezas. «Rinden 3× o más» muestra las que rinden 3× o más que lo normal; cada plataforma muestra solo sus piezas.',
  piecesSearch: 'Filtra la tabla por palabras del título o por el nombre de la fuente.',
  colPiece: 'Título de la pieza, su plataforma, la fuente y la fecha de publicación.',
  colPieceTopic: 'Tema del radar al que pertenece la pieza. El punto de color es su etapa.',
  colRatio:
    'Cuántas veces rinde la pieza frente a lo normal en su canal: 1× es lo normal y a partir de 3× destaca. En lima, las que rinden 3× o más.',
  whereItWorks: 'Los temas y las fuentes que acumulan más piezas que rinden 3× o más.',

  // Expediente
  opportunityRing:
    'Oportunidad (0–100) y puesto en el ranking. «Cómo se calcula» abre el desglose del score.',
  tileNewPieces: 'Piezas nuevas del tema en los últimos 3 días, frente a los 3 días anteriores.',
  tileAcceleration:
    'Cuánto más rápido aparecen piezas en los últimos 3 días que en los 3 anteriores, ajustado por el volumen de las fuentes.',
  tileFit: 'Encaje con tu marca: evaluación editorial de seis criterios, no una medición.',
  tileSources:
    'Fuentes distintas en las que aparece el tema. Un medio o un canal cuenta una vez, y las republicaciones no suman.',
  whyItMatters:
    'Explicación redactada por IA a partir de la evidencia del tema. Es una lectura editorial, no una certeza.',
  evolution:
    'Piezas nuevas por día en la ventana actual (3 días) frente a la anterior. Sirve para ver si el tema acelera.',
  acceleration:
    'Cambio de ritmo frente a la ventana anterior, ajustado por el volumen de las fuentes: no es la resta directa de las barras.',
  fit: 'Seis criterios de 0 a 5 que evalúa la IA con la evidencia. Abre uno para ver la justificación y las piezas en que se apoya.',
  evidence:
    'Las piezas que forman el tema, las que más rinden primero. Pulsa el título para abrir la pieza original.',
  audienceMix:
    'Qué tipo de fuentes impulsan el tema: tecnología, negocio o en español. Sirve para saber a quién le está llegando.',
  performance:
    'Frente a lo normal en su canal: 1× es lo normal y a partir de 3× destaca. La barra llega hasta 6×.',
  scoreBreakdown: 'Cada componente con su valor y el peso con que entra en la oportunidad.',
  whyItWorked:
    'Compara el tipo de gancho del título de las piezas que rinden 3× o más con el del resto del tema, solo con notas originales. «Patrón observado»: el gancho sale al menos el doble que en el resto y en 2 piezas que rinden 3× o más. Con tan pocas piezas es una pista para probar, no una causa.',

  // Crear
  briefPanel:
    'Elige plataforma, objetivo y formato, y genera un brief. Solo se usan opciones cerradas: ningún texto libre llega a la IA.',
  briefPlatform:
    'Dónde se publicará la pieza. Cambia el tono, la extensión y la estructura del brief.',
  briefGoal:
    'Qué se busca: educar explica el tema, conversación invita a opinar y captar leads lleva a un contacto.',
  briefFormat: 'Forma de la pieza: post, carrusel, vídeo corto, vídeo largo o artículo.',
  briefSources:
    'Las piezas de la evidencia que mejor rinden. El brief se escribe a partir de ellas y de los criterios de encaje.',
  copyBrief: 'Copia el brief completo, con sus fuentes, para pegarlo donde quieras.',
  copyLink: 'Copia un enlace que abre esta misma vista con las mismas opciones.',
} as const

export const SCORE_COMPONENT_HELP: Record<Schemas['ScoreComponentName'], string> = {
  momentum:
    'Crecimiento: piezas nuevas, aceleración y piezas que rinden muy por encima de lo normal.',
  audience_fit: 'Encaje con tu marca: evaluación editorial de seis criterios, de 0 a 100.',
  cross_source: 'Fuentes: en cuántas fuentes distintas aparece el tema.',
  freshness: 'Poco cubierto todavía: cuanto menos contenido parecido hay, más alto.',
  actionability: 'Fácil de llevar a contenido: si el tema da para una pieza concreta y útil.',
}
