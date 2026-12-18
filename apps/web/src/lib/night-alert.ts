// 밤 알림: 10분 전 알림이 밤 10시~아침 9시에 울리는 일정. 이런 일정은 저장할 때 알림을 받을지 따로 묻고,
// "알림 받기"를 고른 저장 일정에만 밤에 보낸다(관심 작품이기만 하면 밤에는 울리지 않는다). 화면·서버 공용.
export const QUIET_FROM = 22 * 60;
export const QUIET_TO = 9 * 60;

/** 서울 시각(하루 중 분)이 조용한 시간인지 */
export const isQuietMinute = (m: number) => m >= QUIET_FROM || m < QUIET_TO;

/** 시작 시각("00:00:00")이면 10분 전 알림 시각("23:50"). 그 시각이 밤이 아니면 null */
export function nightAlertTime(startsAt: string | null | undefined): string | null {
  if (!startsAt) return null;
  const [h, m] = startsAt.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const at = (h * 60 + m - 10 + 24 * 60) % (24 * 60);
  if (!isQuietMinute(at)) return null;
  return `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
}

/** "23:50" → "밤 11:50", "06:20" → "새벽 6:20" */
export function nightLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const mm = String(m).padStart(2, "0");
  if (h >= 22) return `밤 ${h - 12}:${mm}`;
  if (h === 0) return `밤 12:${mm}`;
  return `새벽 ${h}:${mm}`;
}
