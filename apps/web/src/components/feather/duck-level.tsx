// 깃털 단계 그림: 알 → 깨어나는 알 → 아기 오리 → 오리 → 멋쟁이 오리 → 황금 오리, 그리고 단계 밖의 운영자 오리(7)(public/feathers).
//   DuckLevel: 전신 그림. 프로필의 단계 카드처럼 크게 보여 줄 때.
//   DuckFace: 동그란 얼굴 아이콘. 이름 왼쪽처럼 어디서나 작게 따라다닐 때. 단계마다 바탕색이 달라 작아도 구분된다.
// 단계(step 1~6)만 넘기면 된다. 이름은 alt로 읽어 주고, 옆에 단계 이름 글자가 함께 있으면 decorative로 감춘다.
import { featherLevelName } from "@/lib/feather-name";

const clamp = (step: number) => Math.min(7, Math.max(1, Math.round(step))); // 7은 운영자 오리

export function DuckLevel({ step, size = 56, decorative = false }: { step: number; size?: number; decorative?: boolean }) {
  const s = clamp(step);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/feathers/duck${s}.webp`}
      alt={decorative ? "" : featherLevelName(s)}
      width={size}
      height={size}
      draggable={false}
      style={{ display: "block", width: size, height: size, objectFit: "contain" }}
    />
  );
}

export function DuckFace({ step, size = 18, decorative = false }: { step: number; size?: number; decorative?: boolean }) {
  const s = clamp(step);
  const name = featherLevelName(s);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/feathers/face${s}.webp`}
      alt={decorative ? "" : name}
      title={name}
      width={size}
      height={size}
      draggable={false}
      style={{ display: "block", flex: "none", width: size, height: size }}
    />
  );
}
