// ─────────────────────────────────────────────────────────────────────────────
// Файл: src/components/CategoryCard.tsx
// Роль: картка групи суден на головному екрані (назва, кількість, опис).
// Компонент «глупий»: нічого не завантажує, лише відображає, що йому дали
//   через props, і повідомляє про натискання через onPress.
//   https://react.dev/learn/passing-props-to-a-component
// ─────────────────────────────────────────────────────────────────────────────
import { Pressable, View } from "react-native";
// https://reactnative.dev/docs/pressable

import { Text } from "react-native-paper";

import { Category } from "@/types/vessel";

// Пропси компонента: яку групу показати і що робити при натисканні.
// https://www.typescriptlang.org/docs/handbook/2/objects.html
interface CategoryCardProps {
  category: Category;
  onPress: () => void;
}

export default function CategoryCard(props: CategoryCardProps) {
  // Картка типу: назва, лічильник золотом, короткий опис.
  // Деструктуризація дістає поля з об'єкта:
  // https://developer.mozilla.org/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment
  const { category, onPress } = props;
  return (
    <Pressable
      onPress={onPress}
      style={{
        marginBottom: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#243d66",
        backgroundColor: "#0c1a33",
        paddingHorizontal: 16,
        paddingVertical: 14,
      }}
    >
      {/* Верхній рядок: назва ліворуч, кількість суден праворуч */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
        {/* flex: 1 дає назві всю вільну ширину: довга назва переноситься
            на новий рядок, а число лишається праворуч. */}
        <Text style={{ color: "#e8eef8", fontSize: 18, fontWeight: "600", flex: 1 }}>
          {category.title}
        </Text>
        <Text style={{ color: "#d6b25e", fontSize: 16 }}>{category.count}</Text>
      </View>
      {/* Опис: які коди ITU входять у групу */}
      <Text style={{ color: "#8fa3c4", marginTop: 4 }}>{category.description}</Text>
    </Pressable>
  );
}
