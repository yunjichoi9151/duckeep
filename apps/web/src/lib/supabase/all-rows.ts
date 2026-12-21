// 한 번에 받을 수 있는 줄 수(Supabase는 한 요청에 최대 1,000줄)를 넘는 목록을 끝까지 받는다.
// .limit(500)처럼 숫자로 잘라 두면 일정이 그 수를 넘는 순간 뒤쪽이 소리 없이 빠진다(내 정보 '일정 100개'처럼).
// page(from, to)는 같은 조건·같은 정렬(겹치거나 빠지지 않게 마지막에 id까지)로 .range(from, to)를 붙여 돌려준다.
const PAGE = 1000;

export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, max = 20000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error || !data) break;
    out.push(...data);
    if (data.length < PAGE) break;
  }
  return out;
}
