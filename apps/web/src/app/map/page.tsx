import type { Metadata } from "next";
import { PlaceMap } from "@/components/map/place-map";
import { PageShell } from "@/components/page-shell";
import { getMapData } from "@/lib/content";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "덕질 장소 지도",
  description: "덕질 팝업·카페·전시를 지도에서 모아 봐요.",
};

export default async function MapPage() {
  const { places, lists } = await getMapData();

  return (
    <PageShell width="wide">
      <PlaceMap
        places={places}
        lists={lists}
        intro={
          <>
            <header className={styles.header}>
              <h1 className={styles.title}>덕질 장소 지도</h1>
              <p className={styles.desc}>소개한 팝업·카페·전시·샵을 모았어요. 핀을 누르면 목록에서 찾아 줘요.</p>
            </header>
          </>
        }
      />
    </PageShell>
  );
}
