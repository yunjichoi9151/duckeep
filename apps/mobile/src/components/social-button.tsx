// 카카오·네이버 로그인 버튼. 각 회사가 정한 색을 쓰고, 높이·모서리·글자는 옷본 버튼 토큰을 따른다.
// 옷본에 소셜 로그인 버튼 변형이 없어 직접 그린다(docs/otbon-feedback.md, 웹 로그인 화면과 같은 이유).
import { Spinner, useOtbon } from "@otbon/react-native";
import { Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { LoginProvider } from "@/lib/auth";

const BRAND = {
  kakao: { bg: "#FEE500", fg: "rgba(0,0,0,0.85)", label: "카카오로 시작하기" },
  naver: { bg: "#03C75A", fg: "#FFFFFF", label: "네이버로 시작하기" },
} as const;

function Logo({ provider, color }: { provider: LoginProvider; color: string }) {
  return provider === "kakao" ? (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path fill={color} d="M12 3C6.48 3 2 6.53 2 10.88c0 2.8 1.86 5.26 4.66 6.65l-.95 3.48c-.08.3.26.54.52.37l4.14-2.75c.53.06 1.07.1 1.63.1 5.52 0 10-3.53 10-7.85S17.52 3 12 3Z" />
    </Svg>
  ) : (
    <Svg width={16} height={16} viewBox="0 0 24 24">
      <Path fill={color} d="M16.27 12.84 7.44 0H0v24h7.73V11.16L16.56 24H24V0h-7.73z" />
    </Svg>
  );
}

export function SocialButton({ provider, onPress, isPending, isDisabled }: { provider: LoginProvider; onPress: () => void; isPending?: boolean; isDisabled?: boolean }) {
  const { t, text } = useOtbon();
  const b = BRAND[provider];
  return (
    <Pressable
      role="button"
      aria-label={b.label}
      aria-busy={isPending}
      disabled={isDisabled || isPending}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 52,
        borderRadius: t.radius.controlLg,
        backgroundColor: b.bg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        opacity: isDisabled ? t.opacity.disabled : pressed ? t.opacity["64"] : 1,
      })}
    >
      {isPending ? (
        <Spinner size="sm" color={b.fg} accessibilityLabel="" />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Logo provider={provider} color={b.fg} />
          <Text style={[text(t.type.labelLg, "600"), { color: b.fg }]}>{b.label}</Text>
        </View>
      )}
    </Pressable>
  );
}
