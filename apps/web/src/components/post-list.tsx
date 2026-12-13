// 게시물 카드 목록. 링크 모음 페이지처럼 한 줄에 세 개, 정사각형 사진 아래 제목만(시리즈 이름은 넣지 않는다).
// 옷본 Card(plain: 상자 없이 사진 + 글)를 그대로 쓴다. 홈·검색·시리즈·태그·찜이 함께 쓴다.
import { Card, CardBody, CardMedia, CardTitle } from "@otbon/react";
import type { PostCard } from "@/lib/content";
import styles from "./post-list.module.css";
import { keepNumbers } from "@/lib/text";

export function PostList({ posts, label = "게시물" }: { posts: PostCard[]; label?: string }) {
  return (
    <ul className={styles.grid} aria-label={label}>
      {posts.map((p) => (
        <Card key={p.id} as="li" variant="plain" href={p.href}>
          {/* 목록은 작은 사진(가로 480px). 작은 사진이 없는 예전 게시물은 대표 사진 */}
          {p.thumbUrl ? <CardMedia src={p.thumbUrl} aspectRatio="1 / 1" /> : null}
          <CardBody>
            <CardTitle level={3} isStrong>
              {keepNumbers(p.title)}
            </CardTitle>
          </CardBody>
        </Card>
      ))}
    </ul>
  );
}
