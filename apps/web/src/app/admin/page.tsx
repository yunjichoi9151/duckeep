import type { Metadata } from "next";
import { Badge, Button, List, ListItem, TextButton } from "@otbon/react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/admin";
import { isCoupangApiReady } from "@/lib/coupang";
import { ConvertCoupangButton } from "./convert-coupang";
import { countNewInquiries, countPostsByStatus, getTodo } from "@/lib/admin-data";
import { STATUS_LABEL } from "./posts/status";
import { formatDay } from "@duckeep/shared";
import { createClient } from "@/lib/supabase/server";
import styles from "./admin.module.css";

export const metadata: Metadata = { title: "관리", robots: { index: false, follow: false } };

// 운영자마다 내용이 달라 미리 만들어 둘 수 없는 화면이다. 요청 때마다 서버에서 그린다.
export const instant = false;

const SECTIONS = [
  { id: "posts", title: "게시물", description: "게시물·아이템 등록", href: "/admin/posts" },
  { id: "settings", title: "프로필·시리즈", description: "홈 프로필, 시리즈 이름과 번호 표기, 제휴 안내 문구", href: "/admin/settings" },
  { id: "schedules", title: "일정", description: "생일카페·팝업·발매·예약 판매 일정. 홈 ‘이번 주 일정’에 나와요", href: "/admin/schedules" },
  { id: "tags", title: "태그", description: "작품·캐릭터·브랜드·판매처 정리, 캐릭터의 작품 연결, 같은 태그 합치기", href: "/admin/tags" },
  { id: "threads", title: "스레드 인증", description: "회원이 요청한 스레드 아이디 확인. 소개글에 코드가 있으면 승인", href: "/admin/threads" },
  { id: "reports", title: "신고", description: "회원이 신고한 일정·자랑글 확인. 3명이 신고하면 바로 가려져요", href: "/admin/reports" },
  { id: "places", title: "장소", description: "지도에 찍을 장소. 게시물의 장소 아이템으로 넣어요", href: "/admin/places" },
  { id: "lists", title: "저장 목록", description: "지역·주제별 구글맵·네이버지도 목록", href: "/admin/lists" },
  { id: "inquiries", title: "문의", description: "방문자가 보낸 정보 수정·삭제 요청·제안", href: "/admin/inquiries" },
  { id: "links", title: "링크 점검", description: "공개한 상품·링크가 아직 열리는지 한 번에 확인", href: "/admin/links" },
  { id: "stats", title: "통계", description: "게시물 방문·링크 클릭·검색어", href: "/admin/stats" },
];

export default async function AdminHome() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const count = async (table: "posts" | "places" | "map_lists") => {
    const { count } = await supabase.from(table).select("id", { count: "exact", head: true });
    return count ?? 0;
  };
  const [posts, byStatus, places, lists, newInquiries, todo] = await Promise.all([
    count("posts"),
    countPostsByStatus(),
    count("places"),
    count("map_lists"),
    countNewInquiries(),
    getTodo(),
  ]);
  const hasTodo = todo.staleCount > 0 || todo.brokenCount > 0 || todo.plainCoupang.length > 0 || newInquiries > 0;

  return (
    <AdminShell
      title="관리"
      end={
        <form action="/admin/logout" method="post">
          <Button type="submit" variant="ghost" size="sm">
            로그아웃
          </Button>
        </form>
      }
    >
      <p className={styles.who}>{admin.email ?? "운영자"} 계정으로 로그인했어요.</p>

      <Button href="/admin/posts/new" iconStart={<PlusIcon />}>
        새 게시물 만들기
      </Button>

      <ul className={styles.stats} aria-label="등록한 것">
        <li className={styles.stat}>
          <span className={styles.statValue}>{posts}</span>
          <span className={styles.statLabel}>게시물</span>
          {/* 공개·예약·초안·숨김 중 있는 것만. 초안이 남아 있으면 공개를 잊은 글이 보인다 */}
          <span className={styles.statHint}>
            {(["published", "scheduled", "draft", "hidden"] as const)
              .filter((k) => byStatus[k] > 0)
              .map((k) => `${STATUS_LABEL[k]} ${byStatus[k]}`)
              .join(" · ") || "아직 없어요"}
          </span>
        </li>
        <li className={styles.stat}>
          <span className={styles.statValue}>{places}</span>
          <span className={styles.statLabel}>장소</span>
        </li>
        <li className={styles.stat}>
          <span className={styles.statValue}>{lists}</span>
          <span className={styles.statLabel}>저장 목록</span>
        </li>
      </ul>

      {hasTodo ? (
        <section className={styles.todo} aria-labelledby="todo-title">
          <h2 id="todo-title" className={styles.sectionTitle}>
            할 일
          </h2>
          <ul className={styles.todoList}>
            {newInquiries ? (
              <li>
                <TextButton href={"/admin/inquiries"} variant="neutral" isInline>
                  새 문의 {newInquiries}개 확인하기
                </TextButton>
              </li>
            ) : null}
            {todo.brokenCount ? (
              <li>
                <TextButton href={"/admin/links"} variant="neutral" isInline>
                  지난 점검에서 끊긴 링크 {todo.brokenCount}개 고치기
                </TextButton>
              </li>
            ) : null}
            {todo.plainCoupang.length ? (
              <li>
                <span>
                  수수료가 안 생기는 일반 쿠팡 주소 {todo.plainCoupang.length}개
                  {isCoupangApiReady() ? null : " · 파트너스 사이트에서 만든 링크로 바꿔 주세요"}
                </span>
                <ul className={styles.todoSub}>
                  {todo.plainCoupang.slice(0, 5).map((i) => (
                    <li key={i.itemId}>
                      <TextButton href={`/admin/posts/${i.postId}`} variant="neutral" isInline>
                        {i.title}
                      </TextButton>
                    </li>
                  ))}
                </ul>
                {isCoupangApiReady() ? <ConvertCoupangButton /> : null}
              </li>
            ) : null}
            {todo.staleCount ? (
              <li>
                <span>가격 확인한 지 30일 넘은 상품 {todo.staleCount}개</span>
                <ul className={styles.todoSub}>
                  {todo.stalePrices.map((i) => (
                    <li key={i.itemId}>
                      <TextButton href={`/admin/posts/${i.postId}`} variant="neutral" isInline>
                  {i.title}
                </TextButton>{" "}
                      <span className={styles.todoMeta}>· {formatDay(i.checkedOn, true)} 기준</span>
                    </li>
                  ))}
                </ul>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {todo.zeroSearches.length ? (
        <section className={styles.todo} aria-labelledby="ideas-title">
          <h2 id="ideas-title" className={styles.sectionTitle}>
            찾았는데 없던 것 <span className={styles.todoMeta}>최근 30일</span>
          </h2>
          <p className={styles.todoMeta}>방문자가 찾았지만 결과가 없던 검색어예요. 다음 카드뉴스 주제로 써 보세요.</p>
          <ol className={styles.todoList}>
            {todo.zeroSearches.map((s) => (
              <li key={s.query}>
                {s.query} <span className={styles.todoMeta}>{s.count}번</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section aria-labelledby="sections-title">
        <h2 id="sections-title" className={styles.sectionTitle}>
          관리 메뉴
        </h2>
        <List aria-label="관리 메뉴">
          {SECTIONS.map((s) => (
            <ListItem
              key={s.id}
              title={s.title}
              description={s.description}
              href={s.href}
              // 꺾쇠(›)는 옷본 ListItem이 href를 보고 붙인다. 새 문의가 있으면 숫자 배지
              end={s.id === "inquiries" && newInquiries ? <Badge variant="count" tone="danger" count={newInquiries} /> : undefined}
            />
          ))}
        </List>
      </section>
    </AdminShell>
  );
}
