// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/app/_layout.tsx
// Роль: кореневий layout застосунку. Усе, що відображається в цьому файлі,
//       обгортає КОЖЕН екран: тема, спільний стан, статус-бар, навігація.
// Як працює: expo-router бачить файл _layout.tsx у папці й використовує його
//       як «рамку» для всіх маршрутів цієї папки та вкладених.
// Докладніше: https://docs.expo.dev/router/basics/layout/
// ─────────────────────────────────────────────────────────────────────────────
import { Stack } from "expo-router";
// Stack — навігація «екран поверх екрана» з кнопкою «назад».
// https://docs.expo.dev/router/basics/layout/
// https://docs.expo.dev/router/advanced/stack/

import { StatusBar } from "expo-status-bar";
// Керує кольором іконок системного рядка (годинник, батарея).
// https://docs.expo.dev/versions/latest/sdk/status-bar/

import { MD3DarkTheme, PaperProvider } from "react-native-paper";
// MD3DarkTheme — готова темна тема Material Design 3.
// PaperProvider — роздає тему всім компонентам react-native-paper.
// https://oss.callstack.com/react-native-paper/docs/guides/theming

import { WatchProvider } from "@/components/AreaBar";
// Префікс "@/" означає папку src/ (налаштовано в tsconfig.json → paths).

// Власна тема: беремо стандартну темну тему й перевизначаємо лише чотири кольори.
// Решта кольорів лишається за замовчуванням.
// Spread-синтаксис (...) копіює всі поля, а наступні ключі їх перезаписують:
// https://developer.mozilla.org/docs/Web/JavaScript/Reference/Operators/Spread_syntax
// Navy як у веб-прев’ю: фон, поверхня, золото.
const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#d6b25e",     // золотий акцент
    background: "#06122a",  // темно-синій фон екрана
    surface: "#0c1a33",     // трохи світліша поверхня (картки, поля)
    onSurface: "#e8eef8",   // колір тексту на поверхні
  },
};

export default function RootLayout() {
  return (
    // Порядок обгорток важливий: те, що всередині, бачить усе, що зовні.
    // Тому і тема, і район доступні на кожному екрані нижче.
    <PaperProvider theme={theme}>
      {/* WatchProvider зберігає вибраний район, щоб усі вкладки ділили його.
          Див. src/components/AreaBar.tsx. */}
      <WatchProvider>
        {/* "light" = світлі іконки статус-бару, бо фон темний */}
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            // Ці три опції фарбують шапку, кнопку «назад» і фон усіх екранів стека
            headerStyle: { backgroundColor: "#06122a" },
            headerTintColor: "#d6b25e",
            contentStyle: { backgroundColor: "#06122a" },
          }}
        >
          {/* Вкладки мають власну шапку (BrandBar), тому стандартну ховаємо.
              name="(tabs)" — це папка src/app/(tabs). Дужки в назві означають
              «група маршрутів»: у самому URL її назви немає.
              https://docs.expo.dev/router/advanced/shared-routes/ */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* Картка судна відкривається поверх вкладок із заголовком «Судно».
              Назва вказує на файл vessel/[id].tsx. */}
          <Stack.Screen name="vessel/[id]" options={{ title: "Судно" }} />
        </Stack>
      </WatchProvider>
    </PaperProvider>
  );
}
