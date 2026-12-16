// 메뉴 아래: 사이트 보기 · 로그아웃
import { Button, TextButton } from "@otbon/react";
import { ExternalIcon } from "@/components/icons";
import styles from "./admin-shell.module.css";

export function AdminNavFooter() {
  return (
    <div className={styles.navFooter}>
      <TextButton href="/" variant="neutral" size="sm" iconEnd={<ExternalIcon />}>
        사이트 보기
      </TextButton>
      <form action="/admin/logout" method="post">
        <Button type="submit" variant="ghost" size="sm">
          로그아웃
        </Button>
      </form>
    </div>
  );
}
