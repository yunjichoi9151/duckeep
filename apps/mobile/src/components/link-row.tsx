import { ListItem } from "@otbon/react-native";
import * as WebBrowser from "expo-web-browser";
import { LinkIcon } from "@/components/icons";

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** 구매처·공식 안내 같은 바깥 링크 한 줄. 앱 안 브라우저로 연다 */
export function LinkRow({ label, url }: { label: string; url: string }) {
  return <ListItem title={label} description={hostOf(url)} start={<LinkIcon />} hasChevron onPress={() => WebBrowser.openBrowserAsync(url)} />;
}
