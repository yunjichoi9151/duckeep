import type { Metadata } from "next";
import { Button } from "@otbon/react";
import { ExternalIcon } from "@/components/icons";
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
  const saveable = lists.filter((l) => l.googleUrl || l.naverUrl);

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
            {saveable.length ? (
              <section className={styles.save} aria-labelledby="save-title">
                <div>
                  <h2 id="save-title" className={styles.saveTitle}>
                    내 지도 앱에 한 번에 저장
                  </h2>
                  <p className={styles.saveDesc}>소개한 장소를 목록째 내 지도 앱 저장 목록에 담아요.</p>
                </div>
                <ul className={styles.saveList}>
                  {saveable.map((l) => (
                    <li key={l.id} className={styles.saveRow}>
                      <span className={styles.saveName}>{l.name}</span>
                      <span className={styles.saveLinks}>
                        {l.naverUrl ? (
                          <Button href={l.naverUrl} isExternal variant="outline" size="sm" iconEnd={<ExternalIcon />}>
                            네이버지도
                          </Button>
                        ) : null}
                        {l.googleUrl ? (
                          <Button href={l.googleUrl} isExternal variant="outline" size="sm" iconEnd={<ExternalIcon />}>
                            구글맵
                          </Button>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        }
      />
    </PageShell>
  );
}
