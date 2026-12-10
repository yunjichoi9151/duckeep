// 버튼처럼 보이는 링크(다른 화면으로 이동). 옷본 Button은 링크를 받지 않아 버튼 토큰으로 맞춰 그린다.
import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./button-link.module.css";

type Props = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "outline";
  iconStart?: ReactNode;
  isExternal?: boolean;
};

export function ButtonLink({ href, children, variant = "primary", iconStart, isExternal }: Props) {
  const className = `${styles.button} ${styles[variant]}`;
  const inner = (
    <>
      {iconStart ? <span className={styles.icon}>{iconStart}</span> : null}
      {children}
    </>
  );
  return isExternal ? (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer">
      {inner}
    </a>
  ) : (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}
