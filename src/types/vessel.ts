// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/types/vessel.ts
// Роль: типи даних застосунку (інтерфейси TypeScript). У рантаймі їх немає:
//       вони існують лише для перевірки коду під час розробки.
//       https://www.typescriptlang.org/docs/handbook/2/objects.html
// Звідки дані: https://openwaters.io/api/ais/
// ─────────────────────────────────────────────────────────────────────────────

// Категорія = група кодів ITU, аналог Category у meals-app.
// https://openwaters.io/api/ais/

// Група суден для головного екрана
export interface Category {
  id: string;            // ключ групи: sail, cargo, tanker…
  title: string;         // назва українською: «Вантажні»
  description: string;   // які коди ITU входять у групу
  count: number;         // скільки суден цього типу в квадраті
}

// Короткі дані судна: достатньо для рядка списку
export interface VesselPreview {
  mmsi: string;          // унікальний номер судна в AIS
  name: string;          // назва або «MMSI …», якщо назви немає
  groupTitle: string;    // назва групи: «Пасажирські»
  flag: string;          // прапор, порожній рядок якщо не передано
  sog: number | null;    // швидкість (Speed Over Ground), вузли; null — немає даних
  navLabel: string;      // стан: «На ходу», «На якорі»…
  lat: number | null;    // широта, градуси
  lon: number | null;    // довгота, градуси
}

// Повні дані судна для картки. extends означає, що всі поля VesselPreview
// успадковуються, а нижче додаються нові.
// https://www.typescriptlang.org/docs/handbook/2/objects.html#extending-types
export interface Vessel extends VesselPreview {
  groupId: string;         // id групи, щоб фільтрувати список
  typeCode: number | null; // код ITU, напр. 70–79 — вантажні
  callsign: string;        // позивний
  cog: number | null;      // курс над ґрунтом (Course Over Ground), градуси
  heading: number | null;  // курс носа; часто не передають
  lengthM: number | null;  // довжина, метри
  beamM: number | null;    // ширина, метри
  lat: number | null;      // повтор з прев’ю, для зручності типу
  lon: number | null;      // те саме
  seenLabel: string;       // «щойно», «12 хв тому»
  source: string;          // звідки позиція: мережа AIS
}

// Тип «number | null» означає «число або null (даних немає)». AIS-приймачі
// часто не отримують усіх полів, тому майже кожне числове поле може бути порожнім.
// https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#union-types

// AIS — Automatic Identification System. Радіосистема, якою судно само 
// передає позицію, швидкість, курс і тип. Саме з неї бере дані Open Waters.
// https://www.imo.org/en/ourwork/safety/pages/ais.aspx
// https://en.wikipedia.org/wiki/Automatic_identification_system

// MMSI — Maritime Mobile Service Identity. Унікальний 9-значний номер суднової 
// радіостанції, як «паспорт» у ефірі AIS. За ним відкривається картка.
// https://en.wikipedia.org/wiki/Maritime_Mobile_Service_Identity

// ITU — International Telecommunication Union. Тут це коди типу судна зі 
// стандарту AIS (ITU-R M.1371).
// https://www.itu.int/en/Pages/default.aspx
// https://www.itu.int/rec/R-REC-M.1371/en
// https://navcen.uscg.gov/ais-class-a-reports
