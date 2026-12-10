// 홈 맨 위 프로필 카드. 링크 모음 페이지의 첫인상이라, 흐르는 그러데이션 표지 위에 프로필 사진을 겹쳐 올린다.
// 옷본 Card(elevated) 안에 표지·사진·이름·SNS를 넣는다. 표지 색은 모두 옷본 색 토큰에서 온다.
import { Avatar, Card, CardBody } from "@otbon/react";
import type { SiteProfile } from "@/lib/content";
import { SocialLinks } from "@/components/social-links";
import styles from "./profile-card.module.css";

/** SNS 주소에서 계정 이름(@계정)을 꺼낸다. 없으면 null */
function handleFrom(links: SiteProfile["links"]): string | null {
  for (const l of links) {
    const m = /\/(@[A-Za-z0-9._]{2,30})\/?$/.exec(l.url) ?? /instagram\.com\/([A-Za-z0-9._]{2,30})\/?$/.exec(l.url);
    if (m) return m[1].startsWith("@") ? m[1] : `@${m[1]}`;
  }
  return null;
}

export function ProfileCard({ profile }: { profile: SiteProfile }) {
  // 소개 글에 계정 이름이 이미 있으면 알약 라벨은 빼서 같은 말을 두 번 하지 않는다
  const found = handleFrom(profile.links);
  const handle = found && !profile.bio.includes(found) ? found : null;
  return (
    <Card variant="elevated" padding="none" as="article" className={styles.card}>
      <div className={styles.cover} aria-hidden="true">
        <span className={styles.grain} />
      </div>
      <CardBody>
        <div className={styles.body}>
          <Avatar src={profile.avatarUrl ?? "/logo-avatar.svg"} name={profile.name} size="xl" isDecorative className={styles.avatar} />
          <div className={styles.titles}>
            <h1 className={styles.name}>{profile.name}</h1>
            {handle ? <p className={styles.handle}>{handle}</p> : null}
          </div>
          {profile.bio ? <p className={styles.bio}>{profile.bio}</p> : null}
          {profile.links.length ? <SocialLinks links={profile.links} /> : null}
        </div>
      </CardBody>
    </Card>
  );
}
