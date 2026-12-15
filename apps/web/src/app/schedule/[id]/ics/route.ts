// 일정을 휴대폰·PC 캘린더에 넣는 파일(.ics). 하루 종일 일정으로 넣고, 시각·장소·메모·주소를 함께 적는다.
import { addDays, SCHEDULE_KIND_LABEL } from "@duckeep/shared";
import { getSchedule } from "@/lib/content";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const day = (d: string) => d.replaceAll("-", "");

/** 한 줄 75바이트 넘으면 접는다(RFC 5545) */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await getSchedule(Number((await params).id));
  if (!s) return new Response("찾는 일정이 없어요", { status: 404 });
  const url = new URL(s.href, request.url).toString();
  const description = [
    `${SCHEDULE_KIND_LABEL[s.kind]}${s.startsAt ? ` · ${s.startsAt} 시작` : ""}`,
    s.note,
    s.buyUrl ? `구매처: ${s.buyUrl}` : "",
    url,
  ]
    .filter(Boolean)
    .join("\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Duckeep//Schedule//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:schedule-${s.id}@duckeep.com`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${day(s.startsOn)}`,
    `DTEND;VALUE=DATE:${day(addDays(s.endsOn ?? s.startsOn, 1))}`,
    `SUMMARY:${esc(s.title)}`,
    `DESCRIPTION:${esc(description)}`,
    s.place ? `LOCATION:${esc([s.place.name, s.place.address].filter(Boolean).join(", "))}` : "",
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="duckeep-schedule-${s.id}.ics"`,
    },
  });
}
