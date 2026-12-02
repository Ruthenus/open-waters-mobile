// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/app/vessel/[id].tsx
// Роль: екран картки одного судна.
// Динамічний маршрут: [id] у назві файлу — змінна частина шляху.
//   /vessel/257123456 → id = "257123456" (це MMSI судна).
//   https://docs.expo.dev/router/basics/notation/#dynamic-routes
// Екран має три стани: завантаження → помилка → готова картка.
// ─────────────────────────────────────────────────────────────────────────────
import { router, useLocalSearchParams } from "expo-router";
// https://docs.expo.dev/router/reference/url-parameters/
// https://docs.expo.dev/router/reference/hooks/#uselocalsearchparams

import { useEffect, useState } from "react";
// https://react.dev/reference/react/useEffect

import { Pressable, ScrollView, View } from "react-native";
// https://reactnative.dev/docs/scrollview

import { ActivityIndicator, Text } from "react-native-paper";

import WatchMap from "@/components/WatchMap";
import { getVesselById } from "@/services/watersApi";
import { Vessel } from "@/types/vessel";

export default function VesselScreen() {
  // Картка одного судна за MMSI.

  // Достаємо id з адреси. Generic <{ id: string }> описує форму параметрів.
  const { id } = useLocalSearchParams<{ id: string }>();
  const [vessel, setVessel] = useState<Vessel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let alive = true; // захист від запізнілих відповідей
    setLoading(true);
    getVesselById(id)
      .then((data) => {
        if (!alive) return;
        // null від API означає «судно не знайдено» (некоректний MMSI у відповіді)
        if (!data) setError("Судно не знайдено");
        else setVessel(data);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setError(err instanceof Error ? err.message : "мережа");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  // Ранні return: якщо стан «завантаження» чи «помилка», решту розмітки не будуємо.
  // https://react.dev/learn/conditional-rendering#conditionally-returning-nothing-with-null
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#06122a", justifyContent: "center" }}>
        <ActivityIndicator color="#d6b25e" />
      </View>
    );
  }

  if (error || !vessel) {
    return (
      <View style={{ flex: 1, backgroundColor: "#06122a", padding: 16 }}>
        <Text style={{ color: "#e8eef8" }}>{error || "Судно не знайдено"}</Text>
      </View>
    );
  }

  // Таблиця фактів «назва → значення». Якщо даних немає, показуємо «—».
  // Тип [string, string][] означає масив пар із двох рядків (кортежів).
  // https://www.typescriptlang.org/docs/handbook/2/objects.html#tuple-types
  // sog — Speed Over Ground (швидкість), cog — Course Over Ground (курс над ґрунтом).
  const facts: [string, string][] = [
    ["Тип", vessel.groupTitle],
    ["Код ITU", vessel.typeCode == null ? "—" : String(vessel.typeCode)],
    ["Прапор", vessel.flag || "—"],
    ["Позивний", vessel.callsign || "—"],
    ["Стан", vessel.navLabel],
    ["Швидкість", vessel.sog == null ? "—" : `${vessel.sog.toFixed(1)} вуз`],
    ["Курс", vessel.cog == null ? "—" : `${Math.round(vessel.cog)}°`],
    ["Довжина", vessel.lengthM == null ? "—" : `${vessel.lengthM} м`],
    ["Чутно", vessel.seenLabel],
  ];
  // Точка на карті: тільки якщо відомі координати
  const points =
    vessel.lat != null && vessel.lon != null
      ? [{ lat: vessel.lat, lon: vessel.lon }]
      : [];
  // Центр карти: позиція судна, а якщо її немає, то Осло-фіорд за замовчуванням
  const focus: [number, number] =
    vessel.lat != null && vessel.lon != null ? [vessel.lat, vessel.lon] : [59.45, 10.7];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#06122a" }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
    >
      {/* router.back() повертає на попередній екран у стеку */}
      <Pressable onPress={() => router.back()}>
        <Text style={{ color: "#d6b25e" }}>Назад</Text>
      </Pressable>
      <Text style={{ color: "#d6b25e", letterSpacing: 1 }}>MMSI {vessel.mmsi}</Text>
      <Text style={{ color: "#e8eef8", fontSize: 32 }}>{vessel.name}</Text>
      <WatchMap focus={focus} points={points} />
      {/* Сітка у дві колонки: кожна клітинка 49.5% ширини (flexWrap переносить
          рядки), а проміжок 1px показує синій фон контейнера й виходить тонка
          лінія-розділювач. https://reactnative.dev/docs/flexbox */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 1, backgroundColor: "#243d66" }}>
        {facts.map(([label, value]) => (
          <View key={label} style={{ width: "49.5%", backgroundColor: "#0c1a33", padding: 12 }}>
            <Text style={{ color: "#8fa3c4", fontSize: 12 }}>{label}</Text>
            <Text style={{ color: "#e8eef8", marginTop: 4, fontWeight: "600" }}>{value}</Text>
          </View>
        ))}
      </View>
      <Text style={{ color: "#8fa3c4", fontSize: 12 }}>
        Джерело: {vessel.source || "Open Waters AIS"}
      </Text>
    </ScrollView>
  );
}
