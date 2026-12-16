import { TextButton, useOtbon } from "@otbon/react-native";
import { Text, View } from "react-native";

/** 섹션 제목 + "전체" */
export function SectionHeader({ title, onMore }: { title: string; onMore?: () => void }) {
  const { t, text } = useOtbon();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: t.layout.margin.mobile }}>
      <Text role="heading" style={[text(t.type.titleSm), { color: t.color.fg.default }]}>
        {title}
      </Text>
      {onMore && (
        <TextButton variant="neutral" size="sm" onPress={onMore}>
          전체
        </TextButton>
      )}
    </View>
  );
}
