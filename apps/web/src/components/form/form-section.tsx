// 작성 화면(일정·굿즈 자랑·추천템)의 묶음 카드: 번호 동그라미 · 제목 · 필수/선택 뱃지 · 칸들
import type { ReactNode } from "react";
import { InfoIcon } from "@/components/icons";
import styles from "./form-section.module.css";

export function FormSection({ step, title, required = false, children }: { step: number; title: string; required?: boolean; children: ReactNode }) {
  const id = `form-step-${step}`;
  return (
    <section className={styles.card} aria-labelledby={id}>
      <h2 id={id} className={styles.head}>
        <span className={styles.step} aria-hidden="true">
          {step}
        </span>
        {title}
        <span className={required ? styles.required : styles.optional}>{required ? "필수" : "선택"}</span>
      </h2>
      {children}
    </section>
  );
}

/** 안내 한 줄(연한 초록 칸 + i 아이콘). 그냥 글처럼 보이지 않게 */
export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <p className={styles.notice}>
      <InfoIcon />
      <span>{children}</span>
    </p>
  );
}

/** 작성 화면 머리: 제목 + 한 줄 소개 */
export function FormPageHead({ title, description }: { title: string; description: string }) {
  return (
    <div className={styles.pageHead}>
      <h1 className={styles.pageTitle}>{title}</h1>
      <p className={styles.pageDesc}>{description}</p>
    </div>
  );
}
