// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/components/VesselCard.tsx
// Роль: один рядок у списку суден: назва, прапор, тип, стан і швидкість.
// Використовується у вкладках «Судна» та «На ходу».
// ─────────────────────────────────────────────────────────────────────────────
import { Pressable, View } from "react-native";
// https://reactnative.dev/docs/pressable

import { Text } from "react-native-paper";

import { VesselPreview } from "@/types/vessel";

// Достатньо «прев’ю»: картці не потрібні повні дані судна. Тому підходить
// і для Vessel, бо він розширює VesselPreview (структурна типізація TypeScript).
// https://www.typescriptlang.org/docs/handbook/2/objects.html#extending-types
interface VesselCardProps {
  vessel: VesselPreview;
  onPress: () => void;
}

export default function VesselCard(props: VesselCardProps) {
  // Рядок списку: назва, тип і швидкість золотом.
  const { vessel, onPress } = props;
  // Швидкість у вузлах (kn) з одним знаком після коми; «—», якщо даних немає.
  // toFixed(1): https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed
  const speed = vessel.sog == null ? "—" : `${vessel.sog.toFixed(1)} kn`;
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        // Лінія-розділювач між рядками
        borderBottomWidth: 1,
        borderBottomColor: "#243d66",
      }}
    >
      {/* Ліва частина: назва і підрядок «прапор · тип · стан» */}
      <View style={{ flex: 1 }}>
        <Text style={{ color: "#e8eef8", fontWeight: "600" }}>{vessel.name}</Text>
        <Text style={{ color: "#8fa3c4", marginTop: 2 }}>
          {/* Прапор показуємо, лише якщо він переданий */}
          {vessel.flag ? `${vessel.flag} · ` : ""}
          {vessel.groupTitle} · {vessel.navLabel}
        </Text>
      </View>
      {/* Права частина: швидкість */}
      <Text style={{ color: "#d6b25e" }}>{speed}</Text>
    </Pressable>
  );
}
