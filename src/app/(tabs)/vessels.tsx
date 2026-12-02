// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/app/(tabs)/vessels.tsx
// Роль: вкладка «Судна». Має два режими, які ділять один і той самий список:
//   1) список однієї групи (прийшли з головної, у параметрах є category);
//   2) пошук за назвою або MMSI (користувач ввів текст і натиснув Enter).
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
// https://react.dev/reference/react/useEffect

import { FlatList, TextInput, View } from "react-native";
// FlatList малює лише видимі рядки, тому добре підходить для довгих списків.
// https://reactnative.dev/docs/textinput
// https://reactnative.dev/docs/flatlist

import { ActivityIndicator, Text } from "react-native-paper";

import { router, useLocalSearchParams } from "expo-router";
// useLocalSearchParams читає параметри URL поточного екрана.
// https://docs.expo.dev/router/reference/url-parameters/
// https://docs.expo.dev/router/reference/hooks/#uselocalsearchparams

import AreaBar, { useWatch } from "@/components/AreaBar";
import VesselCard from "@/components/VesselCard";
import { getVesselsByCategory, searchVessels } from "@/services/watersApi";
import { Vessel } from "@/types/vessel";

export default function VesselsScreen() {
  // Список типу або пошук назви і MMSI.

  // Параметри, передані з головної через router.push: ?category=...&title=...
  // Обидва необов'язкові (?), бо вкладку можна відкрити й напряму.
  const params = useLocalSearchParams<{ category?: string; title?: string }>();
  const { area } = useWatch();
  const [query, setQuery] = useState("");              // текст у полі пошуку
  const [vessels, setVessels] = useState<Vessel[]>([]); // що показуємо в списку
  const [loading, setLoading] = useState(false);

  // Якщо відкрили зі вказаною групою, завантажуємо її суда.
  // Перезавантажуємо при зміні групи або району.
  // ПРИМІТКА: параметр category не скидається після пошуку, тому зміна району
  // знову підвантажить список групи й перезапише результати пошуку.
  useEffect(() => {
    // Без категорії (вкладку відкрили напряму) нічого не робимо
    if (!params.category) return;
    let alive = true; // захист від запізнілих відповідей (див. index.tsx)
    setLoading(true);
    getVesselsByCategory(params.category, area)
      .then((rows) => {
        if (alive) setVessels(rows);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [params.category, area]);

  // Пошук запускається за Enter у полі вводу.
  // async/await — зручніший запис промісів: https://javascript.info/async-await
  async function handleSearch() {
    // API вимагає щонайменше два символи
    if (query.trim().length < 2) return;
    setLoading(true);
    try {
      setVessels(await searchVessels(query.trim()));
    } finally {
      // finally без catch: помилка мережі не обробляється, лише знімається спінер.
      // ПРИМІТКА: щоб показати користувачу помилку, треба додати catch і стан error.
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#06122a" }}>
      <View style={{ padding: 16, gap: 12 }}>
        <Text style={{ color: "#d6b25e", letterSpacing: 2, fontSize: 12 }}>СПИСОК</Text>
        {/* Заголовок: назва групи, а без неї просто «Судна» */}
        <Text style={{ color: "#e8eef8", fontSize: 32 }}>
          {params.title ? params.title : "Судна"}
        </Text>
        <AreaBar />
        {/* Поле пошуку в формі «таблетки» (borderRadius: 999).
            onSubmitEditing спрацьовує на Enter / кнопку «Готово» на клавіатурі. */}
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          placeholder="Назва або MMSI, від двох символів"
          placeholderTextColor="#8fa3c4"
          style={{
            height: 44,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: "#243d66",
            backgroundColor: "#0c1a33",
            color: "#e8eef8",
            paddingHorizontal: 16,
          }}
        />
      </View>
      {/* Поки вантажимо показуємо спінер, інакше список */}
      {loading ? (
        <ActivityIndicator color="#d6b25e" />
      ) : (
        <FlatList
          data={vessels}
          // MMSI унікальний, тому підходить як ключ рядка
          keyExtractor={(item) => item.mmsi}
          style={{ marginHorizontal: 16, borderRadius: 12, backgroundColor: "#0c1a33" }}
          // Що показати, коли список порожній
          ListEmptyComponent={
            <Text style={{ color: "#8fa3c4", textAlign: "center", margin: 24 }}>
              Оберіть тип або введіть назву
            </Text>
          }
          renderItem={({ item }) => (
            <VesselCard
              vessel={item}
              // Перехід на динамічний маршрут /vessel/<mmsi>
              // (файл src/app/vessel/[id].tsx)
              onPress={() => router.push(`/vessel/${item.mmsi}`)}
            />
          )}
        />
      )}
    </View>
  );
}
