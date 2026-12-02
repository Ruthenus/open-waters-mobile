// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/components/BrandBar.tsx
// Роль: фірмова шапка «AIS · Кільватер» із золотою смугою знизу.
// Де використовується: як header для всіх вкладок
//   (див. src/app/(tabs)/_layout.tsx → screenOptions.header).
// ─────────────────────────────────────────────────────────────────────────────
import { View } from "react-native";
// https://reactnative.dev/docs/view

import { Text } from "react-native-paper";
// https://oss.callstack.com/react-native-paper/docs/components/Text

// Шапка як у прев’ю: AIS і назва, золота смуга.
export default function BrandBar() {
  return (
    <View style={{ backgroundColor: "#06122a" }}>
      {/* Рядок із маленьким «AIS» і великою назвою.
          alignItems: "baseline" вирівнює їх по базовій лінії тексту.
          https://reactnative.dev/docs/layout-props#alignitems */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          gap: 12,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 10,
        }}
      >
        <Text style={{ color: "#d6b25e", fontSize: 12, letterSpacing: 2 }}>AIS</Text>
        <Text style={{ color: "#e8eef8", fontSize: 26 }}>Кільватер</Text>
      </View>
      {/* Золота лінія під шапкою */}
      <View style={{ height: 2, backgroundColor: "#d6b25e" }} />
    </View>
  );
}
