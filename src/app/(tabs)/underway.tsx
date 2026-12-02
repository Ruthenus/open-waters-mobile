// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/app/(tabs)/underway.tsx
// Роль: вкладка «На ходу». Судна району, що рухаються зі швидкістю від 0,5 вузла
//       (SOG ≥ 0.5), від найшвидшого до найповільнішого, плюс їх позиції на карті.
// Вузол (kn) — морська миля на годину: https://en.wikipedia.org/wiki/Knot_(unit)
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
// https://react.dev/reference/react/useEffect

import { ScrollView, View } from "react-native";
// https://reactnative.dev/docs/scrollview

import { ActivityIndicator, Text } from "react-native-paper";

import { router } from "expo-router";
// https://docs.expo.dev/router/navigating-pages/

import AreaBar, { useWatch } from "@/components/AreaBar";
import VesselCard from "@/components/VesselCard";
import WatchMap from "@/components/WatchMap";
import { areaById } from "@/lib/areas";
import { getUnderway } from "@/services/watersApi";
import { Vessel } from "@/types/vessel";

export default function UnderwayScreen() {
  // Судна зі швидкістю від половини вузла.
  const { area } = useWatch();
  const watch = areaById(area);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Завантаження списку суден «на ходу» при зміні району
  useEffect(() => {
    let alive = true; // захист від запізнілих відповідей (див. index.tsx)
    setLoading(true);
    getUnderway(area)
      .then((rows) => {
        if (alive) setVessels(rows);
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
  }, [area]);

  // Точки для карти беремо лише з суден, у яких відомі координати.
  // filter залишає потрібні елементи, map перетворює їх на {lat, lon}:
  // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Array/filter
  // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Array/map
  // Приведення "as number" безпечне: null ми вже відфільтрували вище.
  const points = vessels
    .filter((row) => row.lat != null && row.lon != null)
    .map((row) => ({ lat: row.lat as number, lon: row.lon as number }));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#06122a" }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
    >
      <Text style={{ color: "#d6b25e", letterSpacing: 2, fontSize: 12 }}>ЖИВИЙ ЗРІЗ</Text>
      <Text style={{ color: "#e8eef8", fontSize: 32 }}>На ходу</Text>
      <Text style={{ color: "#8fa3c4" }}>
        Судна зі швидкістю від половини вузла.
      </Text>
      <AreaBar />
      {loading ? <ActivityIndicator color="#d6b25e" /> : null}
      {error ? <Text style={{ color: "#e8eef8" }}>{error}</Text> : null}
      <WatchMap focus={watch.focus} points={points} />
      {/* Список без FlatList: усі рядки малюються одразу через map. Це нормально,
          бо екран і так у ScrollView, а суден у районі небагато (FlatList усередині
          ScrollView не рекомендується: https://reactnative.dev/docs/flatlist).
          overflow: "hidden" обрізає кути рядків по закругленню контейнера. */}
      <View style={{ borderRadius: 12, overflow: "hidden", backgroundColor: "#0c1a33" }}>
        {/* Повідомлення «ніхто не йде» не показуємо, поки ще вантажимо */}
        {vessels.length === 0 && !loading ? (
          <Text style={{ color: "#8fa3c4", textAlign: "center", margin: 24 }}>
            Зараз ніхто не йде
          </Text>
        ) : (
          vessels.map((item) => (
            <VesselCard
              key={item.mmsi}
              vessel={item}
              onPress={() => router.push(`/vessel/${item.mmsi}`)}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}
