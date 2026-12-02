// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/app/(tabs)/random.tsx
// Роль: вкладка «Випадкове». Показує одне випадкове судно з вибраного району,
//       його позицію на карті й кнопку «Інше судно».
// Ідея з tick: щоб отримати нове судно без зміни району, ми збільшуємо
//       лічильник; він стоїть у залежностях useEffect і перезапускає запит.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
// https://react.dev/reference/react/useState
// https://react.dev/reference/react/useEffect

import { Pressable, ScrollView } from "react-native";
// Pressable — універсальна «кнопка» з обробкою натискань.
// https://reactnative.dev/docs/pressable

import { ActivityIndicator, Text } from "react-native-paper";

import { router } from "expo-router";
// https://docs.expo.dev/router/navigating-pages/

import AreaBar, { useWatch } from "@/components/AreaBar";
import WatchMap from "@/components/WatchMap";
import { areaById } from "@/lib/areas";
import { getRandomVessel } from "@/services/watersApi";
import { Vessel } from "@/types/vessel";

export default function RandomScreen() {
  // Випадкове судно в обраному районі.
  const { area } = useWatch();
  const watch = areaById(area);
  // Union-тип «Vessel | null»: поки судна немає (або район порожній), значення null.
  // https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#union-types
  const [vessel, setVessel] = useState<Vessel | null>(null);
  const [loading, setLoading] = useState(true);
  // tick — лічильник натискань кнопки. Його зміна перезапускає ефект
  // і обирає нове судно, хоча район той самий.
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true; // захист від запізнілих відповідей
    setLoading(true);
    getRandomVessel(area)
      .then((data) => {
        if (alive) setVessel(data);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [tick, area]);

  // Для карти потрібен масив точок: одна, якщо координати відомі, інакше порожній.
  // ?. — optional chaining: https://developer.mozilla.org/docs/Web/JavaScript/Reference/Operators/Optional_chaining
  // Перевірка != null потрібна, бо lat/lon можуть бути null.
  const points =
    vessel?.lat != null && vessel.lon != null
      ? [{ lat: vessel.lat, lon: vessel.lon }]
      : [];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#06122a" }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
    >
      <Text style={{ color: "#d6b25e", letterSpacing: 2, fontSize: 12 }}>ВИПАДКОВЕ</Text>
      {/* ?? означає «якщо null/undefined, то це значення»:
          https://developer.mozilla.org/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing */}
      <Text style={{ color: "#e8eef8", fontSize: 32 }}>
        {vessel?.name ?? "Порожньо"}
      </Text>
      <Text style={{ color: "#8fa3c4" }}>
        {vessel ? `${vessel.groupTitle} · ${vessel.navLabel} · ${vessel.seenLabel}` : "Немає суден"}
      </Text>
      {/* Золота кнопка: збільшує tick і тим запускає новий вибір.
          setTick((value) => value + 1) — «функціональне» оновлення,
          воно завжди бере актуальне значення:
          https://react.dev/reference/react/useState#updating-state-based-on-the-previous-state */}
      <Pressable
        onPress={() => setTick((value) => value + 1)}
        style={{
          height: 44,
          borderRadius: 999,
          backgroundColor: "#d6b25e",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#1a1406", fontWeight: "700" }}>Інше судно</Text>
      </Pressable>
      <AreaBar />
      {loading ? <ActivityIndicator color="#d6b25e" /> : null}
      <WatchMap focus={watch.focus} points={points} />
      {/* Кнопка картки з'являється, лише якщо судно знайдено */}
      {vessel ? (
        <Pressable
          onPress={() => router.push(`/vessel/${vessel.mmsi}`)}
          style={{
            height: 44,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: "#243d66",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#e8eef8", fontWeight: "600" }}>Відкрити картку</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
