// 로그인 창이 앱으로 돌아오는 주소(duckeep://auth). 안드로이드에서는 이 화면이 잠깐 열릴 수 있어 내 정보로 보낸다.
import { Redirect } from "expo-router";

export default function AuthReturn() {
  return <Redirect href="/me" />;
}
