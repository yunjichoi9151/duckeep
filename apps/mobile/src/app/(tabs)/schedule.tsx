// 일정: 주간 날짜 줄 → 종류 칩 → 고른 날의 목록
import { SCHEDULE_KIND_LABEL, SCHEDULE_KINDS, scheduleKindGroup } from "@duckeep/shared";
import { Badge, EmptyState, IconButton, Tag, TagGroup, TopBar, useOtbon } from "@otbon/react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BookmarkIcon, ChevronIcon } from "@/components/icons";
import { addDays, mondayOf, seoulToday, weekdayLabel } from "@/lib/date";
import { getWeekSchedules, type ScheduleItem } from "@/lib/queries";
import { periodText, scheduleBadge } from "@/lib/status";
import { useLoad } from "@/lib/use-load";

const ALL = "__all";
const md = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;

export default function ScheduleTab() {
  const { t, text } = useOtbon();
  const m = t.layout.margin.mobile;
  const today = seoulToday();
  const [monday, setMonday] = useState(mondayOf(today));
  const [selected, setSelected] = useState(today);
  const [kind, setKind] = useState(ALL);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  const { data, refreshing, refresh } = useLoad(() => getWeekSchedules(monday), [monday]);
  const all = (data ?? []).filter((s) => kind === ALL || scheduleKindGroup(s.kind) === kind);
  const openOn = (day: string) => all.filter((s) => s.startsOn <= day && (s.endsOn ?? s.startsOn) >= day);
  const list = openOn(selected);

  const moveWeek = (n: number) => {
    const next = addDays(monday, n * 7);
    setMonday(next);
    setSelected(next <= today && today <= addDays(next, 6) ? today : next);
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.color.bg.canvas }}>
      <TopBar title="덕질 일정" variant="large" withSafeArea={false} />
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />} contentContainerStyle={{ paddingBottom: t.space.xl }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: m }}>
          <Text style={[text(t.type.labelLg, "600"), { color: t.color.fg.default }]}>
            {md(monday)} – {addDays(monday, 6).slice(5, 7) === monday.slice(5, 7) ? `${Number(addDays(monday, 6).slice(8, 10))}일` : md(addDays(monday, 6))}
          </Text>
          <View style={{ flexDirection: "row" }}>
            <IconButton variant="ghost" size="sm" icon={<ChevronIcon dir="left" />} accessibilityLabel="지난주" onPress={() => moveWeek(-1)} />
            <IconButton variant="ghost" size="sm" icon={<ChevronIcon />} accessibilityLabel="다음 주" onPress={() => moveWeek(1)} />
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 2, paddingHorizontal: m, marginTop: t.space.xs }}>
          {days.map((d) => {
            const on = d === selected;
            const has = openOn(d).length > 0;
            return (
              <Pressable
                key={d}
                onPress={() => setSelected(d)}
                role="button"
                aria-selected={on}
                aria-label={`${md(d)} ${weekdayLabel(d)}요일${d === today ? ", 오늘" : ""}${has ? ", 일정 있음" : ""}`}
                style={{ flex: 1, alignItems: "center", gap: 3, paddingTop: 9, paddingBottom: 8, borderRadius: t.radius["16"], backgroundColor: on ? t.color.bg.accentStrong : "transparent" }}
              >
                <Text style={[text(t.type.labelSm), { color: on ? t.color.fg.onAccentStrong : t.color.fg.tertiary }]}>{weekdayLabel(d)}</Text>
                <Text style={[text(t.type.titleSm), { color: on ? t.color.fg.onAccentStrong : t.color.fg.default }]}>{Number(d.slice(8, 10))}</Text>
                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: has ? (on ? t.color.fg.onAccentStrong : t.color.bg.accentStrong) : "transparent" }} />
              </Pressable>
            );
          })}
        </View>

        <View style={{ paddingHorizontal: m, paddingTop: t.space.lg }}>
          <TagGroup label="종류" selectionMode="single" disallowEmptySelection selectedKeys={new Set([kind])} onSelectionChange={(k) => setKind([...k][0] ?? ALL)}>
            <Tag id={ALL}>전체</Tag>
            {SCHEDULE_KINDS.filter((k) => k !== "other").map((k) => (
              <Tag key={k} id={k}>
                {SCHEDULE_KIND_LABEL[k]}
              </Tag>
            ))}
          </TagGroup>
        </View>

        <View style={{ paddingHorizontal: m, marginTop: t.space.xl }}>
          <Text role="heading" style={[text(t.type.labelMd, "600"), { color: t.color.fg.tertiary }]}>
            {selected === today ? "오늘 · " : ""}
            {md(selected)} {weekdayLabel(selected)}요일
          </Text>
          {list.map((s) => (
            <Row key={s.id} s={s} today={today} />
          ))}
        </View>
        {data && list.length === 0 && <EmptyState title="이 날은 일정이 없어요" description="아는 일정이 있으면 ＋로 올려 주세요" />}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ s, today }: { s: ScheduleItem; today: string }) {
  const { t, text } = useOtbon();
  const badge = scheduleBadge(s.startsOn, s.endsOn, today);
  return (
    <Pressable
      onPress={() => router.push(`/schedule/${s.id}`)}
      role="link"
      aria-label={s.title}
      style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.color.border.subtle }}
    >
      <View style={{ width: 72, height: 90, borderRadius: t.radius["12"], overflow: "hidden", backgroundColor: t.color.bg.subtle }}>
        {s.thumbUrl && <Image source={s.thumbUrl} style={StyleSheet.absoluteFill} contentFit="cover" />}
      </View>
      <View style={{ flex: 1, gap: 6, alignItems: "flex-start" }}>
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
        <Text style={[text(t.type.labelLg, "600"), { color: t.color.fg.default }]} numberOfLines={2}>
          {s.title}
        </Text>
        <Text style={[text(t.type.bodySm), { color: t.color.fg.tertiary }]} numberOfLines={1}>
          {[periodText(s.startsOn, s.endsOn), s.place].filter(Boolean).join(" · ")}
        </Text>
      </View>
      <BookmarkIcon color={t.color.fg.default} />
    </Pressable>
  );
}
