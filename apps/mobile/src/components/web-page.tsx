// 아직 앱 화면이 없는 기능은 웹 페이지로 연결한다(같은 데이터·같은 계정).
import { Button, EmptyState, TopBar, useOtbon } from "@otbon/react-native";
import * as WebBrowser from "expo-web-browser";
import { SafeAreaView } from "react-native-safe-area-context";
import { SITE_URL } from "@/lib/supabase";

export function WebFallback({ title, desc, path, button }: { title: string; desc: string; path: string; button: string }) {
  const { t } = useOtbon();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.color.bg.canvas }}>
      <TopBar title={title} variant="large" withSafeArea={false} />
      <EmptyState title="앱에서는 준비 중이에요" description={desc} action={<Button onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}${path}`)}>{button}</Button>} />
    </SafeAreaView>
  );
}
