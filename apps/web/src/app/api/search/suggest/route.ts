// 검색칸 "비슷한 검색어"용 작품 이름 목록. 한 번 받아 두고 입력할 때마다 브라우저에서 거른다(공개 정보만).
import { NextResponse } from "next/server";
import { getSearchSuggestions } from "@/lib/content";

export async function GET() {
  return NextResponse.json(await getSearchSuggestions(), {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
  });
}
