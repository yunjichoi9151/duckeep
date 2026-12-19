// 포스터로 채우기(+ 굿즈 이름 → 메루카리 검색어): 회원이 올린 포스터 이미지를 Claude(Anthropic API)에 보내 일정 칸 후보를 받는다.
// 키(ANTHROPIC_API_KEY)는 서버에만 둔다. 결과는 후보일 뿐이고, 회원이 확인·고친 뒤 저장한다.
// 비용: Haiku 기준 포스터 한 장에 약 1원.
import "server-only";
import { aiAvailable, AiUnavailable, classifyAiFailure, pauseAi, recordAiUsage, type AiUsage } from "@/lib/ai-status";

const MODEL = "claude-haiku-5-5";
const API_VERSION = "2026-10-21";

export type PosterGuess = {
  title: string;
  kind: "event" | "release" | "anime_movie" | "anime_tv" | "other" | "";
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
    is_schedule: { type: "boolean", description: "행사·팝업·카페·전시·굿즈 판매(발매·예약 판매)·애니 극장판 개봉·TV 애니 방영 안내 포스터인가" },
    title: { type: "string", description: "일정 이름. 『작품 이름』 + 행사 이름 꼴의 한국어(예: 『작품』 팝업스토어). 포스터가 영어·일본어뿐이면 한국 팬이 쓰는 한국어 이름으로. 없으면 빈 문자열" },
    kind: {
      type: "string",
      enum: ["event", "release", "anime_movie", "anime_tv", "other", ""],
      description: "event=현장 행사(팝업·카페·전시·생일카페·공연), release=굿즈 판매(발매·예약 판매·온라인 판매), anime_movie=애니 극장판 개봉, anime_tv=TV·OTT 애니 방영 시작",
    },
    starts_on: { type: "string", description: "시작일 YYYY-MM-DD. 연도가 없으면 오늘 이후 가장 가까운 연도. 모르면 빈 문자열" },
    ends_on: { type: "string", description: "종료일 YYYY-MM-DD. 하루짜리면 시작일과 같게. 모르면 빈 문자열" },
    starts_at: { type: "string", description: "시작 시각 HH:MM(24시간). 행사는 여는 시각, 판매는 판매(예약)가 열리는 시각. 모르면 빈 문자열" },
    place: { type: "string", description: "장소 이름(건물·매장·층). 온라인이면 빈 문자열" },
    address: { type: "string", description: "포스터에 주소가 적혀 있으면 그대로, 없으면 빈 문자열" },
    works: { type: "array", items: { type: "string" }, description: "포스터에 나온 작품·캐릭터 이름. 한국 팬이 쓰는 한국어 정식 이름으로(예: Haikyu!! → 하이큐!!)" },
    perks: { type: "string", description: "특전(구매·입장하면 덤으로 주는 증정품·노벨티·특전 카드 등)만, 조건과 받는 것을 한 줄로. 파는 상품 자체, 구매 수량 제한, 결제·입장·예약 방법, 판매 장소 안내는 특전이 아니니 넣지 말고(그런 안내는 note에), 특전이 없으면 빈 문자열" },
    note: { type: "string", description: "예약 필수·입장 방법 같은 중요한 안내 한 줄. 없으면 빈 문자열" },
  },
  required: ["is_schedule", "title", "kind", "starts_on", "ends_on", "starts_at", "place", "address", "works", "perks", "note"],
  additionalProperties: false,
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

/** 포스터로 채우기를 보여 줄지(키가 있고, 키 오류·크레딧 부족으로 잠시 멈춘 상태가 아니면) */
export const posterReadEnabled = aiAvailable;

/**
 * 포스터 이미지를 읽어 후보를 돌려준다. 일정 포스터가 아니면 null.
 * 키 오류·크레딧 부족·한도 초과면 AiUnavailable을 던진다(부르는 쪽이 잠시 멈춘다).
 */
export async function readPoster(image: ArrayBuffer, today: string, mediaType = "image/jpeg"): Promise<PosterGuess | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("no key");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": API_VERSION },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2000,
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
  if (!res.ok) {
    const reason = await classifyAiFailure(res);
    if (reason) throw new AiUnavailable(reason);
    throw new Error(`anthropic ${res.status}`);
  }
  const data = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: AiUsage };
  await recordAiUsage("poster", data.usage);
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
    kind: (kind === "preorder" ? "release" : ["event", "release", "anime_movie", "anime_tv", "other"].includes(kind) ? kind : "") as PosterGuess["kind"],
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

/**
 * 굿즈 이름들(한국어, 최대 5개) → 굿즈마다 메루카리 검색 단어 목록(일본어 + 한국어 뜻). 한 번에 옮긴다.
 * 예: "우사기 한복 마스코트"(치이카와) → [{ja:"ちいかわ",ko:"치이카와"}, {ja:"うさぎ",ko:"우사기"}, {ja:"マスコット",ko:"마스코트"}, …].
 * 단어는 중요한 순서(작품 → 캐릭터 → 굿즈 종류 → 특징)라, 찾아보기 창에서 뒤쪽 단어를 빼며 넓혀 찾는다.
 * 글만 보내므로 한 번에 0.1원 남짓. 키가 없거나 AI를 멈춰 둔 상태거나 실패하면 null(쓰는 쪽이 사전으로 대신한다).
 */
export async function translateGoodsItems(names: string[], works: { ko: string; ja: string | null }[]): Promise<{ ja: string; ko: string }[][] | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || !names.length || !(await aiAvailable())) return null;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": API_VERSION },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2000,
        messages: [
          {
            role: "user",
            content: `일본 메루카리에서 아래 굿즈들을 찾을 검색 단어를 굿즈마다 만들어 줘.
작품: ${works.map((w) => (w.ja ? `${w.ko}(${w.ja})` : w.ko)).join(", ")}
굿즈(한국어 이름, 순서대로):
${names.map((n, i) => `${i + 1}. ${n}`).join("\n")}
규칙:
- 일본 팬이 실제로 쓰는 표기. 캐릭터 이름은 공식 표기 그대로(예: ちいかわ의 うさぎ는 히라가나), 확실히 알 때만 넣고 모르면 빼.
- 단어 순서: 작품 이름 → 캐릭터 이름 → 굿즈 종류(누이→ぬいぐるみ, 마스코트→マスコット, 아크스탠드→アクリルスタンド처럼 꼭 넣기) → 눈에 띄는 특징. 2~5개.
- 단어마다 ja(일본어 검색 단어, 한국어 섞지 말 것)와 ko(그 단어의 한국어 뜻, 짧게. 이름이면 한국 팬이 쓰는 한국어 이름)를 줘.
- 굿즈 수와 같은 개수로, 같은 순서로.`,
          },
        ],
        output_config: {
          format: {
            type: "json_schema",
            schema: {
              type: "object",
              properties: {
                items: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      words: {
                        type: "array",
                        items: { type: "object", properties: { ja: { type: "string" }, ko: { type: "string" } }, required: ["ja", "ko"], additionalProperties: false },
                      },
                    },
                    required: ["words"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["items"],
              additionalProperties: false,
            },
          },
        },
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      const reason = await classifyAiFailure(res);
      if (reason) await pauseAi(reason);
      return null;
    }
    const data = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: AiUsage };
    await recordAiUsage("goods", data.usage);
    const text = data.content?.find((c) => c.type === "text")?.text;
    if (!text) return null;
    const items = (JSON.parse(text) as { items?: { words?: unknown }[] }).items ?? [];
    if (items.length !== names.length) return null;
    // 한글이 섞인 일본어 단어·너무 긴 단어는 버린다
    return items.map((it) =>
      (Array.isArray(it.words) ? (it.words as { ja?: unknown; ko?: unknown }[]) : [])
        .map((w) => ({ ja: typeof w?.ja === "string" ? w.ja.trim() : "", ko: typeof w?.ko === "string" ? w.ko.trim().slice(0, 20) : "" }))
        .filter((w) => w.ja && w.ja.length <= 30 && !/[가-힣]/.test(w.ja))
        .slice(0, 6),
    );
  } catch {
    return null;
  }
}

/**
 * 한국어 단어 하나 → 메루카리 검색용 일본어 단어 하나. 굿즈 자랑 글쓴이가 검색 단어를 직접 고칠 때 쓴다.
 * 예: "한정"(치이카와) → "限定". 키가 없거나 AI를 멈춰 둔 상태거나 실패하면 null.
 */
export async function translateGoodsWord(word: string, works: string[]): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || !word.trim() || !(await aiAvailable())) return null;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": API_VERSION },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1500,
        messages: [
          {
            role: "user",
            content: `일본 메루카리에서 덕질 굿즈를 찾을 때 쓸 검색 단어로, 아래 한국어 단어를 일본어 단어 하나로 옮겨 줘.
작품: ${works.join(", ") || "모름"}
단어: ${word.trim()}
규칙: 일본 판매자가 실제로 쓰는 표기. 캐릭터 이름은 공식 표기 그대로. 한국어를 섞지 말고 단어만.`,
          },
        ],
        output_config: {
          format: { type: "json_schema", schema: { type: "object", properties: { ja: { type: "string" } }, required: ["ja"], additionalProperties: false } },
        },
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      const reason = await classifyAiFailure(res);
      if (reason) await pauseAi(reason);
      return null;
    }
    const data = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: AiUsage };
    await recordAiUsage("goods", data.usage);
    const text = data.content?.find((c) => c.type === "text")?.text;
    if (!text) return null;
    const ja = String((JSON.parse(text) as { ja?: unknown }).ja ?? "").trim();
    return ja && ja.length <= 30 && !/[가-힣]/.test(ja) ? ja : null;
  } catch {
    return null;
  }
}
