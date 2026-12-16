// 내 정보: 로그인 전(카카오·네이버) → 가입 마무리(활동명·만 14세·약관) → 내 정보(활동명·로그아웃)
import { nicknameProblem } from "@duckeep/shared";
import { Avatar, Button, Checkbox, List, ListItem, Spinner, TextField, TextButton, toast, TopBar, useOtbon } from "@otbon/react-native";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SocialButton } from "@/components/social-button";
import { signInWith, signOut, useMyProfile, useSession, type LoginProvider } from "@/lib/auth";
import { SITE_URL, supabase } from "@/lib/supabase";

export default function MeTab() {
  const { t } = useOtbon();
  const session = useSession();
  const { profile, reload } = useMyProfile(session);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.color.bg.canvas }}>
      <TopBar title="내 정보" variant="large" withSafeArea={false} />
      {session === undefined || (session && profile === undefined) ? (
        <Spinner />
      ) : !session ? (
        <Login />
      ) : profile === null ? (
        <Welcome userId={session.user.id} onDone={reload} />
      ) : profile ? (
        <Profile nickname={profile.nickname} threads={profile.threadsHandle} />
      ) : null}
    </SafeAreaView>
  );
}

function Login() {
  const { t, text } = useOtbon();
  const [pending, setPending] = useState<LoginProvider | null>(null);
  const go = async (p: LoginProvider) => {
    setPending(p);
    const problem = await signInWith(p);
    setPending(null);
    if (problem && problem !== "cancel") toast.show({ message: problem, icon: "error" });
  };
  return (
    <View style={{ paddingHorizontal: t.layout.margin.mobile, paddingTop: t.space.lg, gap: t.space.lg }}>
      <View style={{ gap: t.space.sm }}>
        <Text style={[text(t.type.titleMd), { color: t.color.fg.default }]}>덕킵 시작하기</Text>
        <Text style={[text(t.type.bodyMd), { color: t.color.fg.secondary }]}>
          로그인하면 덕질 일정과 굿즈 자랑을 올리고, 좋아요와 찜을 남길 수 있어요.
        </Text>
      </View>
      <View style={{ gap: t.space.sm }}>
        <SocialButton provider="kakao" isPending={pending === "kakao"} isDisabled={pending !== null && pending !== "kakao"} onPress={() => go("kakao")} />
        <SocialButton provider="naver" isPending={pending === "naver"} isDisabled={pending !== null && pending !== "naver"} onPress={() => go("naver")} />
      </View>
      <Text style={[text(t.type.bodySm), { color: t.color.fg.tertiary }]}>
        카카오·네이버의 이름, 사진, 이메일은 받지 않아요. 회원 번호로만 계정을 구분해요.
      </Text>
    </View>
  );
}

function Welcome({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { t, text } = useOtbon();
  const [nickname, setNickname] = useState("");
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<{ nickname?: string; age?: string; terms?: string }>({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const name = nickname.trim();
    const next = {
      nickname: nicknameProblem(name) ?? undefined,
      age: age ? undefined : "만 14세 이상만 가입할 수 있어요",
      terms: terms ? undefined : "이용약관과 개인정보 처리방침에 동의해 주세요",
    };
    setErrors(next);
    if (next.nickname || next.age || next.terms) return;
    setSaving(true);
    const now = new Date().toISOString();
    const { error } = await supabase.from("profiles").insert({ id: userId, nickname: name, age_confirmed_at: now, terms_agreed_at: now });
    setSaving(false);
    if (error?.code === "23505") return setErrors({ nickname: "이미 쓰는 활동명이에요" });
    if (error) return toast.show({ message: "저장하지 못했어요. 잠시 후 다시 시도해 주세요", icon: "error" });
    onDone();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: t.layout.margin.mobile, paddingTop: t.space.lg, gap: t.space.lg }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: t.space.sm }}>
          <Text style={[text(t.type.titleMd), { color: t.color.fg.default }]}>활동명을 정해 주세요</Text>
          <Text style={[text(t.type.bodyMd), { color: t.color.fg.secondary }]}>덕킵에는 활동명만 보여요.</Text>
        </View>
        <TextField
          label="활동명"
          value={nickname}
          onChange={setNickname}
          description="2~20자, 한글·영문·숫자와 . _ -"
          errorMessage={errors.nickname}
          isInvalid={!!errors.nickname}
          maxLength={20}
          autoComplete="off"
          isRequired
        />
        <View style={{ gap: t.space.xs }}>
          <Checkbox isSelected={age} onChange={setAge} isInvalid={!!errors.age} description={errors.age}>
            만 14세 이상이에요
          </Checkbox>
          <Checkbox isSelected={terms} onChange={setTerms} isInvalid={!!errors.terms} description={errors.terms}>
            이용약관과 개인정보 처리방침에 동의해요
          </Checkbox>
          <View style={{ flexDirection: "row", gap: t.space.md, paddingLeft: t.space.xs }}>
            <TextButton size="sm" variant="neutral" onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/terms`)}>
              이용약관 보기
            </TextButton>
            <TextButton size="sm" variant="neutral" onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`)}>
              개인정보 처리방침 보기
            </TextButton>
          </View>
        </View>
        <Button size="xl" isFullWidth isPending={saving} onPress={submit}>
          가입 마무리
        </Button>
        <TextButton size="sm" variant="neutral" onPress={() => signOut()}>
          다른 계정으로 로그인
        </TextButton>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Profile({ nickname, threads }: { nickname: string; threads: string | null }) {
  const { t, text } = useOtbon();
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: t.space["3xl"] }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: t.space.md, paddingHorizontal: t.layout.margin.mobile, paddingVertical: t.space.lg }}>
        <Avatar name={nickname} size="lg" />
        <View>
          <Text style={[text(t.type.titleSm), { color: t.color.fg.default }]}>{nickname}</Text>
          {threads && <Text style={[text(t.type.bodySm), { color: t.color.fg.tertiary }]}>@{threads} ✓</Text>}
        </View>
      </View>
      <List>
        <ListItem
          title="활동명 바꾸기·탈퇴"
          description="지금은 웹에서 할 수 있어요"
          hasChevron
          onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/me`)}
        />
        <ListItem title="문의하기" hasChevron onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/contact`)} />
      </List>
      <View style={{ paddingHorizontal: t.layout.margin.mobile, marginTop: t.space.xl }}>
        <Button variant="outline" isFullWidth onPress={() => signOut()}>
          로그아웃
        </Button>
      </View>
    </ScrollView>
  );
}
