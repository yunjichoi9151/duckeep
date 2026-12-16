// 탭바 ＋ → 올리기 시트. 앱 안 작성 화면이 생기기 전까지는 웹의 작성 화면을 연다.
import { List, ListItem, useOtbon } from "@otbon/react-native";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { CalendarIcon, CameraIcon } from "@/components/icons";
import { SITE_URL } from "@/lib/supabase";

export default function Upload() {
  const { t, text } = useOtbon();
  const open = async (path: string) => {
    router.back();
    await WebBrowser.openBrowserAsync(`${SITE_URL}${path}`);
  };
  const icon = (node: ReactNode) => (
    <View style={{ width: 48, height: 48, borderRadius: t.radius["16"], backgroundColor: t.color.bg.accentSubtle, alignItems: "center", justifyContent: "center" }}>{node}</View>
  );
  return (
    <View style={{ flex: 1, paddingTop: t.space.xl, backgroundColor: t.color.bg.surface }}>
      <Text role="heading" style={[text(t.type.titleMd), { color: t.color.fg.default, paddingHorizontal: t.layout.margin.mobile, marginBottom: t.space.sm }]}>
        올리기
      </Text>
      <List>
        <ListItem title="일정" description="행사 · 발매 · 예약 판매" start={icon(<CalendarIcon size={24} color={t.color.fg.accent} />)} hasChevron onPress={() => open("/schedule/new")} />
        <ListItem title="굿즈 자랑" description="내 굿즈 사진 공유하기" start={icon(<CameraIcon color={t.color.fg.accent} />)} hasChevron onPress={() => open("/brag/new")} />
      </List>
    </View>
  );
}
