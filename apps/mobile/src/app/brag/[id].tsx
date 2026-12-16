import { Avatar, EmptyState, IconButton, List, Spinner, TopBar, useOtbon } from "@otbon/react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BookmarkIcon, HeartIcon } from "@/components/icons";
import { LinkRow } from "@/components/link-row";
import { getBrag, getLikeCounts } from "@/lib/queries";
import { useLoad } from "@/lib/use-load";

function timeAgo(iso: string) {
  const min = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return `${Math.floor(min / 1440)}일 전`;
}

export default function BragDetail() {
  const { t, text } = useOtbon();
  const m = t.layout.margin.mobile;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const { data } = useLoad(async () => {
    const brag = await getBrag(Number(id));
    const likes = brag ? ((await getLikeCounts("brag", [brag.id])).get(brag.id) ?? 0) : 0;
    return { brag, likes };
  }, [id]);

  const b = data?.brag;
  const photoW = width - m * 2;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.color.bg.canvas }}>
      <TopBar start="back" onBack={back} withSafeArea={false} />
      {!data ? (
        <Spinner />
      ) : !b ? (
        <EmptyState title="자랑글을 찾을 수 없어요" description="지워졌거나 가려진 글이에요" />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: t.space["3xl"] }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: m, paddingBottom: t.space.md }}>
            <Avatar name={b.author.nickname ?? "덕후"} size="md" />
            <View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={[text(t.type.labelLg, "600"), { color: t.color.fg.default }]}>{b.author.nickname ?? "덕후"}</Text>
                {b.author.threads && (
                  <Pressable role="link" aria-label={`스레드 @${b.author.threads}, 인증됨`} onPress={() => WebBrowser.openBrowserAsync(`https://www.threads.com/@${b.author.threads}`)}>
                    <Text style={[text(t.type.bodySm), { color: t.color.fg.tertiary }]}>@{b.author.threads} ✓</Text>
                  </Pressable>
                )}
              </View>
              <Text style={[text(t.type.bodySm), { color: t.color.fg.tertiary }]}>{timeAgo(b.createdAt)}</Text>
            </View>
          </View>

          <View style={{ marginHorizontal: m, borderRadius: t.radius["16"], overflow: "hidden" }}>
            <FlatList
              data={b.photoUrls}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(u) => u}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / photoW))}
              renderItem={({ item, index }) => (
                <Image source={item} style={{ width: photoW, aspectRatio: 4 / 5 }} contentFit="cover" accessibilityLabel={`사진 ${index + 1}/${b.photoUrls.length}`} />
              )}
            />
            {b.photoUrls.length > 1 && (
              <View style={{ position: "absolute", top: 12, right: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: t.radius.full, backgroundColor: "rgba(0,0,0,0.5)" }}>
                <Text style={[text(t.type.labelSm, "600"), { color: t.color.fg.inverse }]}>
                  {page + 1}/{b.photoUrls.length}
                </Text>
              </View>
            )}
          </View>

          {/* 좋아요·찜은 앱 로그인을 붙일 때 누를 수 있게 한다 */}
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: m - 8, paddingTop: t.space.sm }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
              <IconButton variant="ghost" icon={<HeartIcon color={t.color.bg.danger} />} accessibilityLabel={`좋아요 ${data.likes}개`} />
              <Text style={[text(t.type.labelLg, "600"), { color: t.color.fg.default }]}>{data.likes}</Text>
            </View>
            <IconButton variant="ghost" icon={<BookmarkIcon />} accessibilityLabel="찜" />
          </View>

          <Text style={[text(t.type.bodyReading), { color: t.color.fg.default, paddingHorizontal: m, marginTop: t.space.xs }]}>{b.body}</Text>
          {b.tags.length > 0 && (
            <Text style={[text(t.type.labelMd, "600"), { color: t.color.fg.accent, paddingHorizontal: m, marginTop: t.space.sm }]}>
              {b.tags.map((tag) => `#${tag}`).join("  ")}
            </Text>
          )}
          {b.linkUrl && (
            <View style={{ marginTop: t.space.lg }}>
              <List>
                <LinkRow label="구매처" url={b.linkUrl} />
              </List>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
