// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/app/(tabs)/_layout.tsx
// Роль: layout групи вкладок. Малює нижню панель з чотирма вкладками
//       і задає спільну шапку (BrandBar) для всіх них.
// Як зіставляються вкладки з файлами: name у <Tabs.Screen> = ім'я файлу
//       в цій папці без розширення (index.tsx → "index").
// Докладніше: https://docs.expo.dev/router/advanced/tabs/
// ─────────────────────────────────────────────────────────────────────────────
import { Tabs } from "expo-router";
// https://docs.expo.dev/router/advanced/tabs/

import { MaterialCommunityIcons } from "@expo/vector-icons";
// Набір іконок. Назви для name= можна шукати тут: https://icons.expo.fyi/Index

import BrandBar from "@/components/BrandBar";

// Тип кольору іконки. Дістаємо його з пропсів самого компонента через
// ComponentProps, щоб не вигадувати тип вручну.
// Потрібен лише для приведення типів нижче.
// https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html
type IconColor = React.ComponentProps<typeof MaterialCommunityIcons>["color"];

// Чотири вкладки, як екрани прев’ю.
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        // Замість стандартної шапки показуємо власну (назва «Кільватер»).
        // header — це функція, що повертає компонент.
        header: () => <BrandBar />,
        // Колір активної й неактивної вкладки (іконка + підпис)
        tabBarActiveTintColor: "#d6b25e",
        tabBarInactiveTintColor: "#8fa3c4",
        // Нижня панель: фон і лінія зверху
        tabBarStyle: {
          backgroundColor: "#0c1a33",
          borderTopColor: "#243d66",
        },
        // Фон самого екрана вкладки
        sceneStyle: { backgroundColor: "#06122a" },
      }}
    >
      {/* Вкладка 1 — головна: типи суден (файл index.tsx) */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Типи",
          // color може прийти і числом, тому перевіряємо тип і приводимо до IconColor.
          // Це обхід суворої типізації, на роботу не впливає.
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="ferry" size={size} 
            color={(typeof color === "number" ? undefined : color) as IconColor} />
          ),
        }}
      />
      {/* Вкладка 2 — список і пошук (файл vessels.tsx) */}
      <Tabs.Screen
        name="vessels"
        options={{
          title: "Судна",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="magnify" size={size} 
            color={(typeof color === "number" ? undefined : color) as IconColor} />
          ),
        }}
      />
      {/* Вкладка 3 — випадкове судно (файл random.tsx) */}
      <Tabs.Screen
        name="random"
        options={{
          title: "Випадкове",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="dice-multiple" size={size} 
            color={(typeof color === "number" ? undefined : color) as IconColor} />
          ),
        }}
      />
      {/* Вкладка 4 — судна на ходу (файл underway.tsx) */}
      <Tabs.Screen
        name="underway"
        options={{
          title: "На ходу",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="speedometer" size={size} 
            color={(typeof color === "number" ? undefined : color) as IconColor} />
          ),
        }}
      />
    </Tabs>
  );
}
