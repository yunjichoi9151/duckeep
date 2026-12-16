import { SCHEDULE_KIND_LABEL, scheduleKindGroup, type ScheduleKind } from "@duckeep/shared";
import { Badge, EmptyState, List, Spinner, TopBar, useOtbon } from "@otbon/react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinkRow } from "@/components/link-row";
import { seoulToday } from "@/lib/date";
import { publicUrl, supabase } from "@/lib/supabase";
import { periodText, scheduleBadge } from "@/lib/status";
import { useLoad } from "@/lib/use-load";

type Row = {
  id: number;
  kind: ScheduleKind;
  title: string;
  starts_on: string;
  ends_on: string | null;
  note: string;
  source_url: string | null;
  buy_url: string | null;
  place_text: string | null;
  places: { name: string } | null;
  posts: { cover_path: string | null } | null;
};

export default function ScheduleDetail() {
  const { t, text } = useOtbon();
  const m = t.layout.margin.mobile;
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = seoulToday();
  const { data } = useLoad(async () => {
    const { data } = await supabase
      .from("schedules")
      .select("id, kind, title, starts_on, ends_on, note, source_url, buy_url, place_text, places(name), posts(cover_path)")
      .eq("id", Number(id))
      .maybeSingle();
    return { row: (data as unknown as Row | null) ?? null };
  }, [id]);

  const s = data?.row;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.color.bg.canvas }}>
      <TopBar start="back" onBack={back} withSafeArea={false} />
      {!data ? (
        <Spinner />
      ) : !s ? (
        <EmptyState title="일정을 찾을 수 없어요" description="지워졌거나 아직 공개 전이에요" />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: t.space["3xl"] }}>
          {s.posts?.cover_path && (
            <View style={{ marginHorizontal: m, aspectRatio: 4 / 5, borderRadius: t.radius["16"], overflow: "hidden", backgroundColor: t.color.bg.subtle }}>
              <Image source={publicUrl("media", s.posts.cover_path)} style={StyleSheet.absoluteFill} contentFit="cover" />
            </View>
          )}
          <View style={{ paddingHorizontal: m, paddingTop: t.space.lg, gap: t.space.sm }}>
            <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
              {(() => {
                const b = scheduleBadge(s.starts_on, s.ends_on, today);
                return b ? <Badge tone={b.tone}>{b.label}</Badge> : null;
              })()}
              <Text style={[text(t.type.labelMd), { color: t.color.fg.tertiary }]}>{SCHEDULE_KIND_LABEL[scheduleKindGroup(s.kind)]}</Text>
            </View>
            <Text role="heading" style={[text(t.type.titleLg), { color: t.color.fg.default }]}>
              {s.title}
            </Text>
            <Text style={[text(t.type.bodyMd), { color: t.color.fg.secondary }]}>
              {[periodText(s.starts_on, s.ends_on), s.places?.name ?? s.place_text].filter(Boolean).join(" · ")}
            </Text>
            {!!s.note && <Text style={[text(t.type.bodyReading), { color: t.color.fg.default, marginTop: t.space.sm }]}>{s.note}</Text>}
          </View>
          {(s.buy_url || s.source_url) && (
            <View style={{ marginTop: t.space.lg }}>
              <List>
                {s.buy_url ? <LinkRow label="구매처" url={s.buy_url} /> : null}
                {s.source_url ? <LinkRow label="공식 안내" url={s.source_url} /> : null}
              </List>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
