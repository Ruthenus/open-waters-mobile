// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/app/(tabs)/index.tsx
// Роль: головний екран «Типи». Показує карту району з усіма судами
//       і картки груп (вантажні, танкери…) зі счётчиками.
// Потік даних: район (контекст) → getHome() → стан екрана → розмітка.
// ─────────────────────────────────────────────────────────────────────────────
import { router } from "expo-router";
// router — імперативна навігація (router.push, router.back).
// https://docs.expo.dev/router/navigating-pages/

import { useEffect, useState } from "react";
// useState — пам'ять компонента; useEffect — побічні дії (тут: запит до мережі).
// https://react.dev/reference/react/useState
// https://react.dev/reference/react/useEffect

import { ScrollView, View } from "react-native";
// ScrollView — прокручуваний контейнер; View — базовий «блок» (як div).
// https://reactnative.dev/docs/scrollview
// https://reactnative.dev/docs/view

import { ActivityIndicator, Text } from "react-native-paper";
// Компоненти Paper автоматично беруть кольори з теми (див. app/_layout.tsx).
// https://oss.callstack.com/react-native-paper/docs/components/ActivityIndicator
// https://oss.callstack.com/react-native-paper/docs/components/Text

import AreaBar, { useWatch } from "@/components/AreaBar";
import CategoryCard from "@/components/CategoryCard";
import WatchMap, { MapDot } from "@/components/WatchMap";
import { areaById } from "@/lib/areas";
import { getHome } from "@/services/watersApi";
import { Category } from "@/types/vessel";

export default function HomeScreen() {
  // Головна: район, карта квадрата і типи суден.

  // Поточний район береться з контексту; watch — повний опис району
  // (назва, центр карти, bbox). Контекст: https://react.dev/reference/react/useContext
  const { area } = useWatch();
  const watch = areaById(area);

  // Стан екрана: групи, точки для карти, загальна кількість,
  // індикатор завантаження і текст помилки.
  // <Category[]> — це generic: каже TypeScript, що в стані масив Category.
  // https://www.typescriptlang.org/docs/handbook/2/generics.html
  const [categories, setCategories] = useState<Category[]>([]);
  const [points, setPoints] = useState<MapDot[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Завантажуємо дані при відкритті екрана і щоразу, коли змінюється район.
  // Масив залежностей [area] саме це й означає.
  useEffect(() => {
    // alive = false означає, що екран закрито або район змінився.
    // Тоді запізнілу відповідь ігноруємо, щоб не перезаписати свіжі дані
    // («гонка запитів»). Про шаблон: https://react.dev/learn/synchronizing-with-effects#fetching-data
    let alive = true;
    setLoading(true);
    getHome(area)
      .then((data) => {
        if (!alive) return;
        setCategories(data.categories);
        setPoints(data.points);
        setTotal(data.total);
        setError("");
      })
      .catch((err: unknown) => {
        if (!alive) return;
        // err може бути чим завгодно, тому перевіряємо, що це Error
        // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Operators/instanceof
        const message = err instanceof Error ? err.message : "мережа";
        setError(message);
      })
      .finally(() => {
        // finally спрацьовує і при успіху, і при помилці
        // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Promise/finally
        if (alive) setLoading(false);
      });
    // Cleanup: виконується перед наступним запуском ефекту або при закритті екрана
    return () => {
      alive = false;
    };
  }, [area]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: "#06122a" }}
      // gap — відступ між дочірніми елементами: https://reactnative.dev/docs/flexbox#gap
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
    >
      {/* Заголовок: назва акваторії, назва екрана і підсумок */}
      <View>
        <Text style={{ color: "#d6b25e", letterSpacing: 2, fontSize: 12 }}>
          {watch.note.toUpperCase()}
        </Text>
        <Text style={{ color: "#e8eef8", fontSize: 32, marginTop: 6 }}>Типи суден</Text>
        <Text style={{ color: "#8fa3c4", marginTop: 6 }}>
          Один знімок ефіру за кодом ITU. У квадраті {watch.title} видно {total} суден.
        </Text>
      </View>
      {/* Стрічка вибору району */}
      <AreaBar />
      {/* Спінер і помилка показуються умовно: null означає «нічого не малювати».
          https://react.dev/learn/conditional-rendering */}
      {loading ? <ActivityIndicator color="#d6b25e" /> : null}
      {error ? <Text style={{ color: "#e8eef8" }}>{error}</Text> : null}
      {/* Карта району з точками всіх суден */}
      <WatchMap focus={watch.focus} points={points} />
      {/* По картці на кожну групу. key потрібен React, щоб розрізняти елементи списку:
          https://react.dev/learn/rendering-lists
          Натискання відкриває вкладку «Судна» з параметрами category і title
          (їх читає vessels.tsx через useLocalSearchParams). */}
      {categories.map((item) => (
        <CategoryCard
          key={item.id}
          category={item}
          onPress={() =>
            router.push({
              pathname: "/vessels",
              params: { category: item.id, title: item.title },
            })
          }
        />
      ))}
      <Text style={{ color: "#8fa3c4", fontSize: 12 }}>
        Дані: Open Waters AIS. Військові видно, лише якщо самі передають.
      </Text>
    </ScrollView>
  );
}
