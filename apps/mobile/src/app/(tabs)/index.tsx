// 홈: 최애 칩 → 이번 주 덕질 일정(포스터) → 굿즈 자랑(사진 피드) → 덕킵이 고른 덕질템
import { Badge, Button, EmptyState, Tag, TagGroup, useOtbon } from "@otbon/react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BookmarkIcon, HeartIcon } from "@/components/icons";
import { SectionHeader } from "@/components/ui";
import { mondayOf, seoulToday } from "@/lib/date";
import { getBrags, getLatestPicks, getLikeCounts, getWeekSchedules, type BragItem } from "@/lib/queries";
import { periodText, scheduleBadge } from "@/lib/status";
import { useLoad } from "@/lib/use-load";

const ALL = "__all";

export default function Home() {
  const { t, text } = useOtbon();
  const m = t.layout.margin.mobile;
  const today = seoulToday();
  const { data, error, refreshing, refresh } = useLoad(async () => {
    const [schedules, brags, picks] = await Promise.all([getWeekSchedules(mondayOf(today)), getBrags(3), getLatestPicks(1)]);
    const likes = await getLikeCounts("brag", brags.map((b) => b.id));
    return { schedules: schedules.filter((s) => (s.endsOn ?? s.startsOn) >= today), brags, picks, likes };
  }, [today]);

  const [tag, setTag] = useState(ALL);
  const tags = useMemo(() => [...new Set((data?.schedules ?? []).flatMap((s) => s.tags))].slice(0, 8), [data]);
  const schedules = (data?.schedules ?? []).filter((s) => tag === ALL || s.tags.includes(tag));
  const title = [text(t.type.labelLg, "600"), { color: t.color.fg.default }];
  const meta = [text(t.type.bodySm), { color: t.color.fg.tertiary }];
  const pick = data?.picks[0];

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.color.bg.canvas }}>
      <ScrollView contentContainerStyle={{ paddingBottom: t.space.xl }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <View style={{ height: 52, paddingHorizontal: m, justifyContent: "center" }}>
          <Image source={require("../../../assets/logo.png")} style={{ width: 32, height: 32, borderRadius: 9 }} accessibilityLabel="덕킵" />
        </View>

        {tags.length > 0 && (
          <View style={{ paddingHorizontal: m, paddingTop: t.space.xs }}>
            <TagGroup label="최애로 거르기" selectionMode="single" disallowEmptySelection selectedKeys={new Set([tag])} onSelectionChange={(k) => setTag([...k][0] ?? ALL)}>
              <Tag id={ALL}>전체</Tag>
              {tags.map((name) => (
                <Tag key={name} id={name}>
                  {name}
                </Tag>
              ))}
            </TagGroup>
          </View>
        )}

        {error && <Text style={[meta, { paddingHorizontal: m, marginTop: t.space.md }]}>불러오지 못했어요. 당겨서 다시 시도해 주세요.</Text>}

        <View style={{ marginTop: t.space.xl }}>
          <SectionHeader title="이번 주 덕질 일정" onMore={() => router.push("/schedule")} />
          {data && schedules.length === 0 ? (
            <EmptyState title="이번 주 일정이 아직 없어요" description="아는 일정이 있으면 ＋로 올려 주세요" />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: m, paddingTop: 14 }}>
              {schedules.map((s) => {
                const badge = scheduleBadge(s.startsOn, s.endsOn, today);
                return (
                  <Pressable key={s.id} style={{ width: 200 }} onPress={() => router.push(`/schedule/${s.id}`)} role="link" aria-label={s.title}>
                    <View style={{ height: 250, borderRadius: t.radius["16"], overflow: "hidden", backgroundColor: t.color.bg.subtle }}>
                      {s.thumbUrl && <Image source={s.thumbUrl} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />}
                      {badge && (
                        <View style={{ position: "absolute", top: 10, left: 10 }}>
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        </View>
                      )}
                      <View style={[styles.save, { backgroundColor: "rgba(255,255,255,0.92)" }]}>
                        <BookmarkIcon size={17} color={t.color.fg.default} />
                      </View>
                    </View>
                    <Text style={[title, { marginTop: 10 }]} numberOfLines={1}>
                      {s.title}
                    </Text>
                    <Text style={meta} numberOfLines={1}>
                      {[periodText(s.startsOn, s.endsOn), s.place].filter(Boolean).join(" · ")}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        <View style={{ marginTop: t.space["2xl"] }}>
          <SectionHeader title="굿즈 자랑" />
          {data && data.brags.length === 0 ? (
            <EmptyState
              title="첫 굿즈 자랑을 올려 보세요"
              description="내 굿즈 사진을 올리면 다른 덕후들이 볼 수 있어요"
              action={<Button variant="secondary" onPress={() => router.push("/upload")}>올리기</Button>}
            />
          ) : (
            <BragGrid brags={data?.brags ?? []} likes={data?.likes ?? new Map()} />
          )}
        </View>

        {pick && (
          <View style={{ marginTop: t.space["2xl"] }}>
            <SectionHeader title="덕킵이 고른 덕질템" />
            <View style={{ paddingHorizontal: m, marginTop: 14 }}>
              <View style={{ height: 210, borderRadius: t.radius["16"], overflow: "hidden", backgroundColor: t.color.bg.subtle }}>
                {pick.coverUrl && <Image source={pick.coverUrl} style={StyleSheet.absoluteFill} contentFit="cover" />}
              </View>
              <Text style={[title, { marginTop: 10 }]}>{pick.title}</Text>
              {!!pick.summary && (
                <Text style={meta} numberOfLines={1}>
                  {pick.summary}
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** 큰 사진 1장 + 작은 사진 2장 */
function BragGrid({ brags, likes }: { brags: BragItem[]; likes: Map<number, number> }) {
  const { t, text } = useOtbon();
  const [first, ...rest] = brags;
  if (!first) return null;
  const tile = (b: BragItem, style: object) => (
    <Pressable key={b.id} style={[{ borderRadius: t.radius["14"], overflow: "hidden", backgroundColor: t.color.bg.subtle }, style]} onPress={() => router.push(`/brag/${b.id}`)} role="link" aria-label={`${b.author.nickname ?? "덕후"}의 굿즈 자랑`}>
      <Image source={b.photoUrls[0]} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 56, backgroundColor: "rgba(0,0,0,0.28)" }} />
      <View style={{ position: "absolute", left: 10, bottom: 8, flexDirection: "row", alignItems: "center", gap: 3 }}>
        <HeartIcon size={14} color={t.color.bg.danger} filled />
        <Text style={[text(t.type.labelMd, "600"), { color: t.color.fg.inverse }]}>{likes.get(b.id) ?? 0}</Text>
      </View>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", gap: 6, paddingHorizontal: t.layout.margin.mobile, marginTop: 14 }}>
      {tile(first, { flex: 2, height: 240 })}
      {rest.length > 0 && <View style={{ flex: 1, gap: 6 }}>{rest.slice(0, 2).map((b) => tile(b, { height: 117 }))}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  save: { position: "absolute", top: 8, right: 8, width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
});
