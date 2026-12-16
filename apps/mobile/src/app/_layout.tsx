import { OtbonProvider, ToastProvider, type OtbonThemes } from "@otbon/react-native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
// 덕킵 브랜드 토큰. otbon.config.json으로 `otbon build`가 만든다(웹과 같은 설정)
import themes from "../../otbon/dist/native";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // 옷본이 정한 글꼴 이름(Pretendard 정적 글꼴 4개)
  const [loaded] = useFonts({
    "Pretendard-Regular": require("pretendard/dist/public/static/Pretendard-Regular.otf"),
    "Pretendard-Medium": require("pretendard/dist/public/static/Pretendard-Medium.otf"),
    "Pretendard-SemiBold": require("pretendard/dist/public/static/Pretendard-SemiBold.otf"),
    "Pretendard-Bold": require("pretendard/dist/public/static/Pretendard-Bold.otf"),
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    // 덕킵은 밝은 화면만 쓴다
    <OtbonProvider themes={themes as OtbonThemes} mode="light">
      <ToastProvider bottomOffset={56}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: themes.light.color.bg.canvas } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="upload"
            options={{ presentation: "formSheet", sheetAllowedDetents: [0.34], sheetGrabberVisible: true, sheetCornerRadius: themes.light.radius.sheetBottom }}
          />
          <Stack.Screen name="brag/[id]" />
          <Stack.Screen name="schedule/[id]" />
        </Stack>
      </ToastProvider>
    </OtbonProvider>
  );
}
