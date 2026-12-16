import { WebFallback } from "@/components/web-page";

export default function MeTab() {
  return <WebFallback title="내 정보" desc="앱 로그인은 다음 단계에서 붙여요. 지금은 웹에서 로그인하고 찜·내 글을 볼 수 있어요." path="/me" button="웹에서 열기" />;
}
