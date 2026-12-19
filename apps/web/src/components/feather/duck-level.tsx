// 깃털 단계 그림: 알 → 깨어나는 알 → 아기 오리 → 오리 → 멋쟁이 오리 → 황금 오리.
// 덕킵이 직접 그린 단순한 오리(64×64). 단계(step 1~6)만 넘기면 된다. 장식 그림이라 읽어 주지 않는다.
const Y = "#FFD84D"; // 오리 노랑
const Y2 = "#F5BF2A"; // 날개·그림자
const BEAK = "#FF9F43";
const CHEEK = "#FFB3B3";
const INK = "#3D3A35";
const EGG = "#FFF6DF";
const EGG_LINE = "#EADBB5";
const GREEN = "#43A047";
const GOLD = "#FFC233";
const GOLD2 = "#F0A500";

function Eye({ x, y }: { x: number; y: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={2.4} fill={INK} />
      <circle cx={x + 0.8} cy={y - 0.8} r={0.8} fill="#fff" />
    </>
  );
}

/** 옆을 보는 오리(오리·멋쟁이·황금 공용) */
function Duck({ body, wing, children }: { body: string; wing: string; children?: React.ReactNode }) {
  return (
    <>
      <ellipse cx={36} cy={44} rx={20} ry={13} fill={body} />
      <path d="M52 38c5-2 7 1 6 4-1 2-3 3-6 3z" fill={body} />
      <circle cx={24} cy={26} r={11.5} fill={body} />
      <path d="M30 44c6-8 16-8 18 0-4 5-13 6-18 0z" fill={wing} />
      <path d="M13 27c-5 0-7 2-6 4 1 1.5 4 1.6 7 .6z" fill={BEAK} />
      <Eye x={21} y={23} />
      <circle cx={26} cy={30} r={2.2} fill={CHEEK} opacity={0.8} />
      {children}
    </>
  );
}

export function DuckLevel({ step, size = 56 }: { step: number; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      {step <= 1 ? (
        // 알: 점박이 알
        <>
          <ellipse cx={32} cy={36} rx={17} ry={22} fill={EGG} stroke={EGG_LINE} strokeWidth={1.5} />
          <circle cx={25} cy={30} r={2.2} fill={EGG_LINE} />
          <circle cx={37} cy={24} r={1.6} fill={EGG_LINE} />
          <circle cx={38} cy={42} r={2.6} fill={EGG_LINE} />
          <circle cx={27} cy={47} r={1.5} fill={EGG_LINE} />
        </>
      ) : step === 2 ? (
        // 깨어나는 알: 금 간 껍질 위로 아기 오리가 빼꼼
        <>
          <circle cx={32} cy={27} r={12} fill={Y} />
          <Eye x={28} y={25} />
          <Eye x={36} y={25} />
          <path d="M29.5 30h5l-2.5 3z" fill={BEAK} />
          <path d="M15 36l5-5 5 5 7-6 6 6 6-5 5 5a17 21 0 0 1-34 0z" fill={EGG} stroke={EGG_LINE} strokeWidth={1.5} strokeLinejoin="round" />
          <path d="M20 22l-4-4M44 22l4-4M32 12v-4" stroke={GOLD2} strokeWidth={2} strokeLinecap="round" />
        </>
      ) : step === 3 ? (
        // 아기 오리: 동글동글 정면
        <>
          <ellipse cx={32} cy={44} rx={17} ry={14} fill={Y} />
          <circle cx={32} cy={26} r={13} fill={Y} />
          <path d="M31 13c1-4 4-5 5-3-2 0-3 1-3 3z" fill={Y2} />
          <Eye x={27} y={24} />
          <Eye x={37} y={24} />
          <ellipse cx={32} cy={30.5} rx={4.5} ry={2.6} fill={BEAK} />
          <circle cx={23} cy={30} r={2.4} fill={CHEEK} opacity={0.8} />
          <circle cx={41} cy={30} r={2.4} fill={CHEEK} opacity={0.8} />
          <path d="M16 42c-3 4 0 8 5 6M48 42c3 4 0 8-5 6" fill={Y2} />
        </>
      ) : step === 4 ? (
        <Duck body={Y} wing={Y2} />
      ) : step === 5 ? (
        // 멋쟁이 오리: 초록 리본
        <Duck body={Y} wing={Y2}>
          <path d="M26 36l-6-3v7zM26 36l6-3v7z" fill={GREEN} />
          <circle cx={26} cy={36.5} r={2} fill="#2E7D32" />
        </Duck>
      ) : (
        // 황금 오리: 금빛 몸 + 왕관 + 반짝이
        <Duck body={GOLD} wing={GOLD2}>
          <path d="M16 16l2-7 4 4 3-6 3 6 4-4 1 7z" fill={GOLD2} stroke="#D98E00" strokeWidth={1} strokeLinejoin="round" />
          <path d="M53 14l1.5 3.5L58 19l-3.5 1.5L53 24l-1.5-3.5L48 19l3.5-1.5zM8 44l1 2.2 2.2 1-2.2 1L8 50.4l-1-2.2-2.2-1 2.2-1z" fill={GOLD2} />
        </Duck>
      )}
    </svg>
  );
}
