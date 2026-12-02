// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/services/watersApi.ts
// Роль: весь «мережевий» шар застосунку. Екрани нічого не знають про URL і формат
//       відповіді, а викликають готові функції: getHome, getCategories,
//       getVesselsByCategory, searchVessels, getVesselById, getRandomVessel,
//       getUnderway.
// Схема роботи:
//   1) loadAll(area) один раз завантажує «знімок» району й кешує його на 40 с;
//   2) решта функцій лише фільтрують цей знімок (без нових запитів);
//   3) пошук і картка судна роблять власні запити.
// Документація API: https://openwaters.io/api/ais/
// Формат відповіді — GeoJSON: https://datatracker.ietf.org/doc/html/rfc7946
// ─────────────────────────────────────────────────────────────────────────────
import { Category, Vessel } from "@/types/vessel";
import { areaById } from "@/lib/areas";

// https://openwaters.io/api/ais/
// Базова адреса API: усі запити будуються від неї.
const API = "https://ais.openwaters.io/v1/vessels";

// Квадрат < 100 кв. градусів: ліміт анонімного доступу.
// Район береться з src/lib/areas.ts, не з одного фіорду.

// Групи суден за кодом типу ITU. Для кожної є функція test: вона каже,
// чи належить код до групи. Групи перевіряються по черзі, перша підходяща виграє.
// Таблиця кодів: https://www.itu.int/rec/R-REC-M.1371/en
//               https://navcen.uscg.gov/ais-class-a-reports
const GROUPS: {
  id: string;
  title: string;
  description: string;
  test: (code: number) => boolean;
}[] = [
  {
    id: "sail",
    title: "Вітрильники",
    description: "Код ITU 36.",
    test: (code) => code === 36,
  },
  {
    id: "pleasure",
    title: "Прогулянкові",
    description: "Код ITU 37.",
    test: (code) => code === 37,
  },
  {
    id: "fish",
    title: "Рибальські",
    description: "Код ITU 30.",
    test: (code) => code === 30,
  },
  {
    id: "passenger",
    title: "Пасажирські",
    description: "Коди ITU 60–69.",
    test: (code) => code >= 60 && code <= 69, // діапазон кодів
  },
  {
    id: "cargo",
    title: "Вантажні",
    description: "Коди ITU 70–79.",
    test: (code) => code >= 70 && code <= 79,
  },
  {
    id: "tanker",
    title: "Танкери",
    description: "Коди ITU 80–89.",
    test: (code) => code >= 80 && code <= 89,
  },
  {
    id: "tug",
    title: "Буксири",
    description: "Коди ITU 31, 32, 52.",
    test: (code) => code === 31 || code === 32 || code === 52, // окремі коди
  },
  {
    id: "service",
    title: "Службові",
    description: "Лоцман, SAR, охорона, порт.",
    // includes: https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Array/includes
    test: (code) => [50, 51, 53, 54, 55, 58].includes(code),
  },
  {
    id: "military",
    title: "Військові",
    description: "Код ITU 35. Часто мовчать.",
    test: (code) => code === 35,
  },
];

// Словник «код навігаційного статусу AIS → текст українською».
// Record<number, string> = об'єкт, де ключі числа, а значення рядки:
// https://www.typescriptlang.org/docs/handbook/utility-types.html#recordkeys-type
// Повна таблиця статусів: https://navcen.uscg.gov/ais-class-a-reports
const NAV: Record<number, string> = {
  0: "На ходу",
  1: "На якорі",
  5: "Біля причалу",
  7: "Ловить рибу",
  8: "Під вітрилом",
};

// Визначає групу за кодом ITU. Якщо коду немає або він не підійшов
// до жодної групи, повертає службову групу «other».
function groupFor(code: number | null) {
  if (code == null) {
    return {
      id: "other",
      title: "Інші",
      description: "Тип не передано.",
    };
  }
  return (
    GROUPS.find((group) => group.test(code)) ?? {
      id: "other",
      title: "Інші",
      description: "Інший код ITU.",
    }
  );
}

// Безпечно перетворює невідоме значення на число.
// Повертає null, якщо це не число (NaN і Infinity теж відкидаються).
// API — зовнішнє джерело, тому довіряти типам у відповіді не можна.
// https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite
function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

// Перетворює час останнього сигналу (ISO-рядок) на «щойно», «12 хв тому», «3 год тому».
// Date.parse: https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Date/parse
function seenLabel(iso: string): string {
  const at = Date.parse(iso);
  // Не вдалося розібрати дату
  if (!Number.isFinite(at)) return "час невідомий";
  // Math.max(0, …) захищає від від'ємних хвилин, якщо годинники розходяться.
  // 60000 мс = 1 хвилина.
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60000));
  if (minutes < 1) return "щойно";
  if (minutes < 60) return `${minutes} хв тому`;
  return `${Math.round(minutes / 60)} год тому`;
}

// Перетворює один об'єкт GeoJSON (feature) на наш Vessel.
// Повертає null, якщо запис некоректний. Тип параметра описує лише потрібні поля.
// У GeoJSON позиція лежить у geometry.coordinates як [довгота, широта]
// (саме в такому порядку!): https://datatracker.ietf.org/doc/html/rfc7946#section-3.1.1
function parseFeature(feature: {
  geometry?: { coordinates?: number[] } | null;
  properties?: Record<string, unknown>;
}): Vessel | null {
  const props = feature.properties ?? {};
  const mmsi = String(props.mmsi ?? "");
  // MMSI має бути числом із 7–9 цифр, інакше запис ігноруємо.
  // Регулярні вирази: https://developer.mozilla.org/docs/Web/JavaScript/Guide/Regular_expressions
  if (!/^\d{7,9}$/.test(mmsi)) return null;
  const coords = feature.geometry?.coordinates;
  const code = num(props.type);
  const group = groupFor(code);
  const status = num(props.nav_status);
  return {
    mmsi,
    // Якщо назва порожня, показуємо «MMSI …»
    name: String(props.name ?? "").trim() || `MMSI ${mmsi}`,
    groupId: group.id,
    groupTitle: group.title,
    typeCode: code,
    flag: String(props.flag ?? ""),
    callsign: String(props.callsign ?? ""),
    sog: num(props.sog),       // швидкість над ґрунтом (Speed Over Ground)
    cog: num(props.cog),       // курс над ґрунтом (Course Over Ground)
    heading: num(props.heading),
    // «—» без статусу, а невідомий код дає «Інший стан»
    navLabel: status == null ? "—" : (NAV[status] ?? "Інший стан"),
    lengthM: num(props.length),
    beamM: num(props.beam),
    // coords[1] = широта, coords[0] = довгота
    lat: Array.isArray(coords) ? num(coords[1]) : null,
    lon: Array.isArray(coords) ? num(coords[0]) : null,
    seenLabel: seenLabel(String(props.seen ?? "")),
    source: String(props.source ?? ""),
  };
}

// Єдина точка мережевого запиту: усі функції нижче викликають її.
async function request(url: string): Promise<{ features?: unknown[] } & Record<string, unknown>> {
  // https://developer.mozilla.org/docs/Web/API/Fetch_API
  // ПРИМІТКА: у браузері заголовок User-Agent змінити не можна, його ігнорують.
  const response = await fetch(url, {
    headers: {
      Accept: "application/geo+json",
      "User-Agent": "open-waters/1.0 (course)",
    },
  });
  // fetch не кидає помилку на 404/500, тому перевіряємо response.ok самі.
  // Кинута помилка потрапляє в .catch на екрані.
  // https://developer.mozilla.org/docs/Web/API/Response/ok
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

// Кеш у пам'яті: id району → час завантаження і список суден.
// Map: https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Map
// Живе, доки відкритий застосунок. ПРИМІТКА: змінну не перепризначають,
// тож достатньо const.
let cache = new Map<string, { at: number; rows: Vessel[] }>();

// Знімок квадрата. Повтор протягом 40 с береться з пам'яті.
// Так п'ять екранів не б'ють по API щоразу, коли користувач перемикає вкладки.
async function loadAll(area: string): Promise<Vessel[]> {
  const watch = areaById(area);
  const hit = cache.get(watch.id);
  // Кеш свіжий (молодший за 40 000 мс): мережу не чіпаємо
  if (hit && Date.now() - hit.at < 40000) return hit.rows;
  // max_age=6h: суда, що подавали сигнал за останні 6 годин
  const data = await request(
    `${API}?bbox=${watch.bbox}&max_age=6h&kind=vessel`,
  );
  // Розбираємо кожен об'єкт, а некоректні (null) викидаємо.
  // Parameters<typeof parseFeature>[0] — «тип першого аргументу parseFeature»:
  // https://www.typescriptlang.org/docs/handbook/utility-types.html#parameterstype
  // Тип-предикат «row is Vessel» каже TypeScript, що після filter null уже немає:
  // https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates
  const rows = ((data.features ?? []) as Parameters<typeof parseFeature>[0][])
    .map(parseFeature)
    .filter((row): row is Vessel => row != null);
  cache.set(watch.id, { at: Date.now(), rows });
  return rows;
}

// Знімок головної: лічильники типів і крапки на карту.
export async function getHome(area = "oslo") {
  const rows = await loadAll(area);
  // Лише судна з відомими координатами
  const points = rows
    .filter((row) => row.lat != null && row.lon != null)
    .map((row) => ({ lat: row.lat as number, lon: row.lon as number }));
  // getCategories знову викличе loadAll, але відповідь уже в кеші
  return { total: rows.length, categories: await getCategories(area), points };
}

// Групи суден із кількістю у вибраному районі
export async function getCategories(area = "oslo"): Promise<Category[]> {
  const rows = await loadAll(area);
  // Для кожної відомої групи рахуємо кількість суден
  const known = GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    description: group.description,
    count: rows.filter((row) => row.groupId === group.id).length,
  }));
  // Скільки суден потрапило в «Інші»
  const other = rows.filter((row) => row.groupId === "other").length;
  return [
    // Порожні групи ховаємо, окрім «Військових»: їх показуємо завжди, навіть із нулем
    ...known.filter((group) => group.count > 0 || group.id === "military"),
    {
      id: "other",
      title: "Інші",
      description: "Тип не ввійшов у групи вище.",
      count: other,
    },
  ].filter((group) => group.count > 0 || group.id === "military");
}

// Усі судна однієї групи в районі
export async function getVesselsByCategory(id: string, area = "oslo"): Promise<Vessel[]> {
  const rows = await loadAll(area);
  return rows.filter((row) => row.groupId === id);
}

// Пошук назви або MMSI. q має бути від двох символів.
// Шукає по всьому світу (без bbox) за останні 24 години.
export async function searchVessels(query: string): Promise<Vessel[]> {
  const data = await request(
    // encodeURIComponent екранує пробіли та спецсимволи в URL:
    // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent
    `${API}?q=${encodeURIComponent(query)}&max_age=24h&kind=vessel`,
  );
  return ((data.features ?? []) as Parameters<typeof parseFeature>[0][])
    .map(parseFeature)
    .filter((row): row is Vessel => row != null);
}

// Одна картка: GET /v1/vessels/{mmsi}.
// Відповідь сама є одним feature, тому масиву features тут немає.
export async function getVesselById(mmsi: string): Promise<Vessel | null> {
  const data = await request(`${API}/${mmsi}`);
  return parseFeature(data as Parameters<typeof parseFeature>[0]);
}

// Випадкове судно району; null, якщо суден немає.
export async function getRandomVessel(area = "oslo"): Promise<Vessel | null> {
  const rows = await loadAll(area);
  if (rows.length === 0) return null;
  // Math.random() дає число з [0, 1). Множимо на довжину й округляємо вниз,
  // і виходить випадковий індекс від 0 до length-1.
  // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Math/random
  return rows[Math.floor(Math.random() * rows.length)];
}

// Судна зі швидкістю від 0.5 вузла, від найшвидшого до найповільнішого.
export async function getUnderway(area = "oslo"): Promise<Vessel[]> {
  const rows = await loadAll(area);
  return rows
    // Невідома швидкість (null) вважається нулем
    .filter((row) => (row.sog ?? 0) >= 0.5)
    // sort від більшого до меншого: b мінус a.
    // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Array/sort
    .sort((a, b) => (b.sog ?? 0) - (a.sog ?? 0));
}
