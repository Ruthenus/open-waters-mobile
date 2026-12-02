// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/components/WatchMap.tsx
// Роль: проста карта без сторонніх бібліотек. Малює сітку 3×3 растрових тайлів
//       навколо центра й кладе поверх золоті крапки суден.
// Принцип «slippy map»: світ розрізано на квадрати 256×256 px. На зумі Z
//   їх 2^Z по кожній осі, а кожен має адресу /Z/x/y.png.
//   https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
// https://react.dev/reference/react/useState

import { Image, View } from "react-native";
// https://reactnative.dev/docs/image
// https://reactnative.dev/docs/view

import { Text } from "react-native-paper";

// Темні тайли CARTO, як карта у веб-прев’ю.
// ПРИМІТКА: насправді нижче завантажуються тайли OpenStreetMap, а не CARTO.
// Правила використання тайлів OSM (потрібен коректний User-Agent, без масових запитів):
// https://operations.osmfoundation.org/policies/tiles/
// https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames
const ZOOM = 11;  // рівень масштабу (більше число = детальніше, менший охоплення)
const TILE = 256; // розмір одного тайла в пікселях

// Точка на карті: координати судна
export interface MapDot {
  lat: number;
  lon: number;
}

interface WatchMapProps {
  focus: [number, number]; // центр карти: [широта, довгота]
  points?: MapDot[];       // судна для малювання (необов'язково)
}

// Переводить широту/довготу у «світові» координати тайлової сітки
// (проекція Web Mercator). Результат дробовий: ціла частина — номер тайла,
// дробова — положення всередині нього.
// Формули: https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames#Mathematics
// Про проекцію: https://en.wikipedia.org/wiki/Web_Mercator_projection
function worldOf(lat: number, lon: number) {
  const n = 2 ** ZOOM;                       // кількість тайлів по одній осі на цьому зумі
  const x = ((lon + 180) / 360) * n;         // довгота лінійно мапиться в x
  const rad = (lat * Math.PI) / 180;         // градуси → радіани
  // Широта в Меркатора мапиться нелінійно, звідси логарифм і тангенс
  const y =
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
  return { x, y };
}

export default function WatchMap(props: WatchMapProps) {
  // Сітка 3×3 навколо району і золоті крапки суден.
  const { focus, points = [] } = props;
  // Ширина контейнера невідома до першого layout, тому зберігаємо її в стані
  const [width, setWidth] = useState(0);
  const center = worldOf(focus[0], focus[1]);
  // Тайл у лівому верхньому куті сітки: центральний тайл мінус один.
  // Від нього рахуємо положення всіх крапок.
  const originX = Math.floor(center.x) - 1;
  const originY = Math.floor(center.y) - 1;
  // Дев'ять тайлів: зсуви -1, 0, 1 по обох осях навколо центрального.
  // flatMap «розплющує» масив масивів в один:
  // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Array/flatMap
  const cells = [-1, 0, 1].flatMap((dy) =>
    [-1, 0, 1].map((dx) => ({
      x: Math.floor(center.x) + dx,
      y: Math.floor(center.y) + dy,
    })),
  );
  // Коефіцієнт перерахунку «пікселі тайла → реальні пікселі екрана»:
  // уся сітка має ширину TILE * 3 умовних пікселів, а на екрані займає width.
  const scale = width > 0 ? width / (TILE * 3) : 0;

  return (
    <View
      // Запам'ятовуємо реальну ширину, коли контейнер отримав розмір
      // https://reactnative.dev/docs/view#onlayout
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{
        width: "100%",
        // ширина : висота = 1.6 : 1. https://reactnative.dev/docs/layout-props#aspectratio
        // ПРИМІТКА: через це дев'ять тайлів стискаються по вертикалі (вони стають
        // не квадратними), а координати крапок нижче рахуються так, ніби вони
        // квадратні. Тому крапки зсуваються по вертикалі відносно карти.
        // Виправлення: aspectRatio: 1 або окремий scaleY = height / (TILE * 3).
        aspectRatio: 1.6,
        overflow: "hidden",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#243d66",
        backgroundColor: "#06122a",
      }}
    >
      {/* Шар карти: 9 зображень у три ряди (flexWrap переносить рядок
          кожні 3 елементи, бо кожен займає 33.3% ширини). */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", width: "100%", height: "100%" }}>
        {cells.map((cell) => (
          <Image
            key={`${cell.x}-${cell.y}`}
            style={{ width: "33.333%", height: "33.333%" }}
            source={{
              // Стандартна адреса тайла: /зум/x/y.png
              uri: `https://tile.openstreetmap.org/${ZOOM}/${cell.x}/${cell.y}.png`,
            }}
          />
        ))}
      </View>
      {/* Шар крапок: малюємо, лише коли відома ширина (scale > 0) */}
      {scale > 0
        ? points.slice(0, 80).map((point, index) => { // не більше 80, щоб не гальмувало
            const world = worldOf(point.lat, point.lon);
            // Зсув від лівого верхнього тайла сітки, у пікселях екрана.
            // «- 4» центрує крапку 8×8 на її позиції.
            const left = (world.x - originX) * TILE * scale - 4;
            const top = (world.y - originY) * TILE * scale - 4;
            // Пропускаємо крапки поза видимою областю.
            // ПРИМІТКА: для top порівнюється з width, а не з height контейнера.
            if (left < -8 || top < -8 || left > width || top > width) return null;
            return (
              <View
                key={`${point.lat}-${point.lon}-${index}`}
                style={{
                  position: "absolute", // кладемо поверх карти за координатами
                  left,
                  top,
                  width: 8,
                  height: 8,
                  borderRadius: 4,      // половина розміру дає коло
                  backgroundColor: "#d6b25e",
                  borderWidth: 1,
                  borderColor: "#06122a",
                }}
              />
            );
          })
        : null}
      {/* Підпис авторських прав у куті: ліцензія OSM вимагає вказувати авторство.
          https://www.openstreetmap.org/copyright */}
      <Text
        style={{
          position: "absolute",
          right: 8,
          bottom: 6,
          color: "#8fa3c4",
          fontSize: 10,
        }}
      >
        © OSM · CARTO
      </Text>
    </View>
  );
}
