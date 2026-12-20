// 지금 배포의 표시. 열어 둔 화면(옛 배포)이 자기 값과 비교해 새 배포가 나왔는지 안다.
export function GET() {
  return Response.json({ id: process.env.NEXT_PUBLIC_BUILD_ID ?? "" }, { headers: { "Cache-Control": "no-store" } });
}
