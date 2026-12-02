// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/components/AreaBar.tsx
// Роль: «спільний район» для всіх вкладок. Файл містить три речі:
//   1) WatchProvider — тримає вибраний район у React Context;
//   2) useWatch()    — хук, яким екрани читають/міняють район;
//   3) AreaBar       — стрічка кнопок-чипів для вибору району.
// Чому Context: район має бути однаковим на всіх вкладках, а передавати його
//   пропсами через навігацію незручно.
//   https://react.dev/learn/passing-data-deeply-with-context
// ─────────────────────────────────────────────────────────────────────────────
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
// createContext — створює «канал» даних; useContext — читає його;
// useMemo — кешує значення між рендерами.
// https://react.dev/reference/react/createContext
// https://react.dev/reference/react/useContext
// https://react.dev/reference/react/useMemo

import { Pressable, ScrollView, Text } from "react-native";
// https://reactnative.dev/docs/pressable
// https://reactnative.dev/docs/scrollview

import { AREAS, AreaId } from "@/lib/areas";

// Спільний район для всіх вкладок.
// Watch = що лежить у контексті: поточний район і функція його зміни.
type Watch = { area: AreaId; pick: (id: AreaId) => void };

// Контекст створюється порожнім (null); справжнє значення дає WatchProvider.
const WatchContext = createContext<Watch | null>(null);

// Провайдер: тримає вибраний район і роздає його всім нащадкам.
// Підключений один раз у src/app/_layout.tsx.
export function WatchProvider(props: { children: ReactNode }) {
  const [area, pick] = useState<AreaId>("oslo"); // стартовий район
  // useMemo, щоб об'єкт value не створювався заново без потреби
  // і не перемальовував споживачів контексту. Перераховується лише коли змінився area.
  const value = useMemo(() => ({ area, pick }), [area]);
  return <WatchContext.Provider value={value}>{props.children}</WatchContext.Provider>;
}

// Хук для доступу до району. Якщо компонент поза провайдером,
// повертаємо безпечне значення за замовчуванням замість падіння.
export function useWatch(): Watch {
  const value = useContext(WatchContext);
  if (!value) return { area: "oslo", pick: () => undefined };
  return value;
}

// Горизонтальна стрічка кнопок-«чипів» для вибору району.
// Показується на кожному екрані, а вибір спільний завдяки контексту.
export default function AreaBar() {
  const { area, pick } = useWatch();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {AREAS.map((item) => {
        // on = цей чип зараз вибраний
        const on = item.id === area;
        return (
          <Pressable
            key={item.id}
            onPress={() => pick(item.id)}
            style={{
              marginRight: 8,
              height: 44, // 44 px — мінімальний зручний розмір для дотику
              justifyContent: "center",
              borderRadius: 999,
              paddingHorizontal: 16,
              // Вибраний чип золотий, решта темні
              backgroundColor: on ? "#d6b25e" : "#0c1a33",
              borderWidth: 1,
              borderColor: on ? "#d6b25e" : "#243d66",
            }}
          >
            <Text style={{ color: on ? "#1a1406" : "#e8eef8", fontWeight: "600" }}>
              {item.title}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
