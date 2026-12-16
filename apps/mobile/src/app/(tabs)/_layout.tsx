// 하단 탭바: 홈 · 일정 · ＋ · 찾기 · 내 정보.
// 옷본 TabBar에는 가운데 "만들기(＋)" 버튼 변형이 없어, 같은 토큰(t.tabBar)으로 직접 그린다(docs/otbon-feedback.md).
import { useOtbon } from "@otbon/react-native";
import { router, Tabs } from "expo-router";
import type { ReactElement } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarIcon, HomeIcon, PersonIcon, PlusIcon, SearchIcon } from "@/components/icons";

const TABS: Record<string, { label: string; icon: (on: boolean, color: string) => ReactElement }> = {
  index: { label: "홈", icon: (on, c) => <HomeIcon color={c} filled={on} strokeWidth={on ? 2 : 1.7} /> },
  schedule: { label: "일정", icon: (on, c) => <CalendarIcon color={c} strokeWidth={on ? 2 : 1.7} /> },
  search: { label: "찾기", icon: (on, c) => <SearchIcon color={c} strokeWidth={on ? 2 : 1.7} /> },
  me: { label: "내 정보", icon: (on, c) => <PersonIcon color={c} strokeWidth={on ? 2 : 1.7} /> },
};

// 탭 막대가 받는 값 중 여기서 쓰는 것만(@react-navigation/bottom-tabs의 BottomTabBarProps 일부)
type TabBarArgs = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: {
    emit: (e: { type: "tabPress"; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
    navigate: (name: string) => void;
  };
};

function DuckeepTabBar({ state, navigation }: TabBarArgs) {
  const { t, text } = useOtbon();
  const insets = useSafeAreaInsets();
  const tb = t.tabBar;
  return (
    <View
      role="tablist"
      style={{ flexDirection: "row", height: tb.height + insets.bottom, paddingBottom: insets.bottom, borderTopWidth: t.borderWidth["1"], borderTopColor: tb.color.border, backgroundColor: tb.color.bg }}
    >
      {state.routes.map((route, i) => {
        if (route.name === "new") {
          return (
            <Pressable key={route.key} role="button" aria-label="올리기" onPress={() => router.push("/upload")} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              {({ pressed }) => (
                <View
                  style={{
                    width: 52,
                    height: 40,
                    borderRadius: t.radius.controlLg,
                    backgroundColor: pressed ? t.color.bg.accentPressed : t.color.bg.accentStrong,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <PlusIcon color={t.color.fg.onAccentStrong} />
                </View>
              )}
            </Pressable>
          );
        }
        const tab = TABS[route.name];
        if (!tab) return null;
        const on = state.index === i;
        const fg = on ? tb.color.fgSelected : tb.color.fg;
        return (
          <Pressable
            key={route.key}
            role="tab"
            aria-selected={on}
            aria-label={tab.label}
            onPress={() => {
              const e = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigation.navigate(route.name);
            }}
            style={({ pressed }) => ({ flex: 1, alignItems: "center", justifyContent: "center", gap: tb.gap, opacity: pressed ? t.opacity["64"] : 1 })}
          >
            {tab.icon(on, fg)}
            <Text style={[text(tb.labelType, on ? "600" : undefined), { color: fg }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <DuckeepTabBar {...(props as unknown as TabBarArgs)} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="schedule" />
      <Tabs.Screen name="new" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
