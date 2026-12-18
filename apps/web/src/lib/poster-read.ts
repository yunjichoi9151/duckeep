// 포스터로 채우기: 회원이 올린 포스터 이미지를 Claude(Anthropic API)에 보내 일정 칸 후보를 받는다.
// 키(ANTHROPIC_API_KEY)는 서버에만 둔다. 결과는 후보일 뿐이고, 회원이 확인·고친 뒤 저장한다.
// 비용: Haiku 기준 포스터 한 장에 약 1원.
import "server-only";

const MODEL = "claude-haiku-5-5";
const API_VERSION = "2026-10-21";

export type PosterGuess = {
  title: string;
  kind: "event" | "release" | "preorder" | "other" | "";
  startsOn: string;
  endsOn: string;
  startsAt: string;
  place: string;
  address: string;
  works: string[];
  perks: string;
  note: string;
};

const SCHEMA = {
  type: "object",
  properties: {
    is_schedule: { type: "boolean", description: "행사·팝업·카페·전시·발매·예약 판매 안내 포스터인가" },
    title: { type: "string", description: "일정 이름. 『작품 이름』 + 행사 이름 꼴의 한국어(예: 『작품』 팝업스토어). 포스터가 영어·일본어뿐이면 한국 팬이 쓰는 한국어 이름으로. 없으면 빈 문자열" },
    kind: { type: "string", enum: ["event", "release", "preorder", "other", ""], description: "event=현장 행사(팝업·카페·전시·생일카페·공연), release=발매, preorder=예약 판매" },
    starts_on: { type: "string", description: "시작일 YYYY-MM-DD. 연도가 없으면 오늘 이후 가장 가까운 연도. 모르면 빈 문자열" },
    ends_on: { type: "string", description: "종료일 YYYY-MM-DD. 하루짜리면 시작일과 같게. 모르면 빈 문자열" },
    starts_at: { type: "string", description: "시작 시각 HH:MM(24시간). 운영 시간의 여는 시각. 모르면 빈 문자열" },
    place: { type: "string", description: "장소 이름(건물·매장·층). 온라인이면 빈 문자열" },
    address: { type: "string", description: "포스터에 주소가 적혀 있으면 그대로, 없으면 빈 문자열" },
    works: { type: "array", items: { type: "string" }, description: "포스터에 나온 작품·캐릭터 이름. 한국 팬이 쓰는 한국어 정식 이름으로(예: Haikyu!! → 하이큐!!)" },
    perks: { type: "string", description: "특전 조건과 받는 것을 한 줄로. 없으면 빈 문자열" },
    note: { type: "string", description: "예약 필수·입장 방법 같은 중요한 안내 한 줄. 없으면 빈 문자열" },
  },
  required: ["is_schedule", "title", "kind", "starts_on", "ends_on", "starts_at", "place", "address", "works", "perks", "note"],
  additionalProperties: false,
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

export function posterReadEnabled(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

/** 포스터 이미지를 읽어 후보를 돌려준다. 일정 포스터가 아니면 null */
export async function readPoster(image: ArrayBuffer, today: string, mediaType = "image/jpeg"): Promise<PosterGuess | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("no key");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": API_VERSION },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 800,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: Buffer.from(image).toString("base64") } },
            {
              type: "text",
              text: `오늘은 ${today}(한국 시간)이야. 이 이미지는 덕질(애니·게임·만화) 행사나 굿즈 발매를 알리는 포스터일 수 있어. 일정 등록 칸을 채울 정보를 포스터에 적힌 것만으로 뽑아 줘. 적혀 있지 않은 건 지어내지 말고 빈 값으로 둬. 글은 한국어로 쓰되, 이름은 포스터 표기를 따라.`,
            },
          ],
        },
      ],
      output_config: { format: { type: "json_schema", schema: SCHEMA } },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`anthropic ${res.status}`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = data.content?.find((c) => c.type === "text")?.text;
  if (!text) throw new Error("empty");
  const g = JSON.parse(text) as Record<string, unknown>;
  if (!g.is_schedule) return null;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const startsOn = str(g.starts_on, 10);
  const endsOn = str(g.ends_on, 10);
  const startsAt = str(g.starts_at, 5);
  const kind = str(g.kind, 10);
  return {
    title: str(g.title, 100),
    kind: (["event", "release", "preorder", "other"].includes(kind) ? kind : "") as PosterGuess["kind"],
    startsOn: DATE.test(startsOn) ? startsOn : "",
    endsOn: DATE.test(endsOn) ? endsOn : "",
    startsAt: TIME.test(startsAt) ? startsAt : "",
    place: str(g.place, 100),
    address: str(g.address, 200),
    works: Array.isArray(g.works) ? g.works.filter((w): w is string => typeof w === "string").map((w) => w.trim()).filter(Boolean).slice(0, 5) : [],
    perks: str(g.perks, 200),
    note: str(g.note, 300),
  };
}
