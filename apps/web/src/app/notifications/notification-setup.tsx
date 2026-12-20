"use client";

// 알림 켜기 화면. 지금 연 환경에 따라 다른 안내를 보여 준다.
//   1) 앱 안 브라우저(스레드·인스타·카톡 등): 일반 브라우저로 옮기기
//   2) 아이폰에서 Safari 등으로 연 경우: (로그인 →) 홈 화면에 추가 → 홈 화면 덕킵에서 켜기
//      iOS 17.2부터는 홈 화면에 추가할 때 로그인이 같이 넘어가서, Safari에서 먼저 로그인하게 한다
//   3) 알림을 못 쓰는 브라우저: 크롬·사파리로 열기
//   4) 로그인 전: 로그인
//   5) 알림을 막아 둔 경우: 브라우저·기기 설정에서 다시 허용하는 법
//   6) 켤 수 있음 / 켜져 있음: 켜기·끄기, 알림 종류, 시험 알림
import { useEffect, useState, useSyncExternalStore } from "react";
import { Banner, Button, Switch, TextButton, toast } from "@otbon/react";
import { BellIcon, CopyIcon, ExternalIcon, ShareIcon } from "@/components/icons";
import { browserClient, useMember } from "@/components/member/use-member";
import { IN_APP_LABEL, openExternalUrl, readBrowserEnv, type BrowserEnv } from "@/lib/browser-env";
import { PUSH_PUBLIC_KEY, type PushDevice } from "@/lib/push-config";
import { favoriteTags, savedSchedules } from "@/lib/saved";
import { FavoritePicker, type FandomTag } from "@/components/schedule/favorite-picker";
import styles from "./page.module.css";

const noSubscribe = () => () => {};
let envCache: BrowserEnv | null = null;
const getEnv = () => (envCache ??= devOverride(readBrowserEnv()));

/** 개발 서버에서만: ?env=threads-android 처럼 다른 환경의 안내를 미리 본다(배포 빌드에서는 빠진다) */
function devOverride(env: BrowserEnv): BrowserEnv {
  if (process.env.NODE_ENV !== "development") return env;
  const v = new URLSearchParams(location.search).get("env");
  if (!v) return env;
  const [a, b] = v.split("-");
  const platform = (["ios", "android", "desktop"].includes(b) ? b : a) as BrowserEnv["platform"];
  const inApp = a in IN_APP_LABEL ? (a as BrowserEnv["inApp"]) : null;
  return {
    ...env,
    platform,
    inApp,
    standalone: a === "home",
    pushSupported: a === "nopush" ? false : env.pushSupported,
    permission: a === "denied" ? "denied" : env.permission,
    iosVersion: platform === "ios" ? (a === "old" ? 15.8 : 18.1) : null,
    iosBrowser: platform === "ios" ? "safari" : null,
    androidBrowser: platform === "android" ? "chrome" : null,
  };
}

const PAGE_PATH = "/notifications/settings";
const loginHref = `/login?next=${encodeURIComponent(PAGE_PATH)}`;

/** VAPID 공개 키(base64url) → 브라우저가 받는 바이트 */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const deviceOf = (env: BrowserEnv): PushDevice => (env.platform === "desktop" ? "desktop" : env.platform);

async function copyAddress() {
  const url = `${location.origin}${PAGE_PATH}`;
  try {
    await navigator.clipboard.writeText(url);
    toast.show({ message: "주소를 복사했어요. 브라우저 주소창에 붙여 넣어 주세요", icon: "success" });
  } catch {
    toast.show({ message: `주소를 직접 입력해 주세요: ${url}` });
  }
}

export function NotificationSetup({ loggedIn, fandomTags }: { loggedIn: boolean; fandomTags: FandomTag[] }) {
  const env = useSyncExternalStore(noSubscribe, getEnv, () => null);
  // 접속 환경을 알기 전(서버에서 그릴 때)에는 안내 상자와 같은 크기의 빈 자리를 둔다(화면이 튀지 않게)
  if (!env) return <div className={styles.placeholder} aria-hidden="true" />;

  if (env.inApp) return <InAppGuide env={env} />;
  if (env.platform === "ios" && !env.standalone) return <IosHomeScreenGuide env={env} loggedIn={loggedIn} />;
  if (!env.pushSupported) return <UnsupportedGuide env={env} />;
  if (!loggedIn) return <LoginFirst standalone={env.standalone} />;
  return <PushPanel env={env} fandomTags={fandomTags} />;
}

function Steps({ children }: { children: React.ReactNode }) {
  return <ol className={styles.steps}>{children}</ol>;
}

function InAppGuide({ env }: { env: BrowserEnv }) {
  const app = IN_APP_LABEL[env.inApp!];
  const external = openExternalUrl(env, `${location.origin}${PAGE_PATH}`);
  const browser = env.platform === "ios" ? "Safari" : "크롬";
  return (
    <section className={styles.card} aria-labelledby="inapp-title">
      <h2 id="inapp-title" className={styles.cardTitle}>
        {app} 안에서는 알림을 받을 수 없어요
      </h2>
      <p className={styles.text}>
        {app}에서 링크를 열면 {app} 안의 작은 브라우저로 열려요. 알림은 {browser} 같은 일반 브라우저에서만 켤 수 있어요.
      </p>
      {external ? (
        <Button href={external} iconStart={<ExternalIcon />} isFullWidth>
          {env.inApp === "kakaotalk" || env.inApp === "line" ? "다른 브라우저로 열기" : `${browser}으로 열기`}
        </Button>
      ) : null}
      <p className={styles.subhead}>{external ? "버튼이 안 되면 직접 옮겨 주세요" : "이렇게 옮겨 주세요"}</p>
      <Steps>
        {env.platform === "ios" ? (
          <>
            <li>화면 위나 아래에 있는 ··· 또는 공유 버튼을 눌러요</li>
            <li>
              <b>외부 브라우저에서 열기</b>(또는 <b>Safari로 열기</b>)를 눌러요
            </li>
            <li>Safari에서 이 화면이 다시 열리면, 안내를 따라 알림을 켜요</li>
          </>
        ) : (
          <>
            <li>화면 오른쪽 위의 ⋮(점 세 개) 메뉴를 눌러요</li>
            <li>
              <b>외부 브라우저에서 열기</b>(또는 <b>Chrome으로 열기</b>)를 눌러요
            </li>
            <li>크롬이나 삼성 인터넷에서 이 화면이 다시 열리면, 알림을 켜요</li>
          </>
        )}
      </Steps>
      <TextButton onPress={copyAddress} iconStart={<CopyIcon />} variant="neutral">
        메뉴가 없으면 주소 복사하기
      </TextButton>
    </section>
  );
}

function IosHomeScreenGuide({ env, loggedIn }: { env: BrowserEnv; loggedIn: boolean }) {
  if (env.iosVersion !== null && env.iosVersion < 16.4) {
    return (
      <Banner
        tone="warning"
        title="iOS 16.4 이상에서 알림을 받을 수 있어요"
        description="설정 → 일반 → 소프트웨어 업데이트에서 iOS를 업데이트한 뒤 다시 와 주세요."
      />
    );
  }
  // iOS 17.2부터 홈 화면에 추가할 때 로그인 쿠키가 같이 넘어간다. 그보다 낮으면 홈 화면 덕킵에서 한 번 더 로그인한다
  const carriesLogin = env.iosVersion === null || env.iosVersion >= 17.2;
  // iOS 26 Safari는 공유 버튼이 주소창의 ≡(또는 ⋯) 메뉴 안에 있다
  const safariMenu = env.iosBrowser === "safari" && env.iosVersion !== null && env.iosVersion >= 26;
  const shareWhere = env.iosBrowser === "chrome" ? "주소창 오른쪽의 공유 버튼" : "화면 아래(또는 주소창 옆)의 공유 버튼";
  return (
    <section className={styles.card} aria-labelledby="ios-title">
      <h2 id="ios-title" className={styles.cardTitle}>
        아이폰은 홈 화면에 추가한 덕킵에서 알림을 받아요
      </h2>
      <p className={styles.text}>아이폰은 브라우저 탭에서는 알림을 받을 수 없어요. 홈 화면에 덕킵을 추가하면 앱처럼 알림이 와요.</p>
      {env.iosBrowser === "other" ? (
        <Banner tone="info" title="Safari에서 여는 게 가장 확실해요" description="이 브라우저에서는 홈 화면 추가가 안 될 수 있어요." />
      ) : null}
      <ol className={styles.steps}>
        {!loggedIn ? (
          <li>
            <span>
              <b>먼저 로그인해 주세요.</b>{" "}
              {carriesLogin ? "로그인한 채로 추가하면 홈 화면 덕킵도 로그인된 상태로 시작해요." : "알림은 로그인한 회원에게 보내요."}
            </span>
            <div className={styles.stepAction}>
              <Button href={loginHref} size="sm">
                로그인하기
              </Button>
            </div>
          </li>
        ) : (
          <li className={styles.done}>로그인했어요 ✓</li>
        )}
        {safariMenu ? (
          <li>
            주소창의 <b>≡</b>(또는 <b>⋯</b>) 버튼을 누르고 <b>공유</b>를 눌러요
          </li>
        ) : (
          <li>
            {shareWhere}
            <span className={styles.inlineIcon}>
              <ShareIcon />
            </span>
            을 눌러요
          </li>
        )}
        <li>
          목록에서 <b>홈 화면에 추가</b>를 눌러요. 안 보이면 아래로 내리거나 <b>더 보기</b>를 눌러요
        </li>
        {env.iosVersion !== null && env.iosVersion >= 26 ? (
          <li>
            <b>웹 앱으로 열기</b>가 켜져 있는지 보고 <b>추가</b>를 눌러요
          </li>
        ) : (
          <li>
            오른쪽 위 <b>추가</b>를 눌러요
          </li>
        )}
        <li>
          홈 화면에 생긴 <b>Duckeep</b> 아이콘으로 열면 알림 켜기 안내가 나와요
          {!carriesLogin ? " (이때 한 번 더 로그인해요)" : ""}
        </li>
      </ol>
    </section>
  );
}

function UnsupportedGuide({ env }: { env: BrowserEnv }) {
  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>이 브라우저에서는 알림을 받을 수 없어요</h2>
      <p className={styles.text}>
        {env.platform === "android"
          ? "크롬이나 삼성 인터넷으로 열면 알림을 켤 수 있어요."
          : "크롬·엣지·사파리 최신 버전에서 열면 알림을 켤 수 있어요."}
      </p>
      <TextButton onPress={copyAddress} iconStart={<CopyIcon />} variant="neutral">
        주소 복사하기
      </TextButton>
    </section>
  );
}

function LoginFirst({ standalone }: { standalone: boolean }) {
  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>로그인하면 알림을 켤 수 있어요</h2>
      <ul className={styles.text}>
        <li>관심 작품에 새 일정이 올라오면 바로</li>
        <li>매일 아침 9시: 오늘 열리는 관심 작품·저장한 일정 브리핑</li>
        <li>티켓팅·선착순처럼 시작 시각이 있는 일정은 10분 전에</li>
        <li>저장한 팝업·전시는 여는 날, 마감 3일 전, 마지막 날에</li>
      </ul>
      <p className={styles.caption}>고른 관심 작품과 저장한 일정을 기준으로 알려 드려서, 계정이 필요해요.</p>
      {standalone ? (
        <p className={styles.caption}>
          여기서 로그인이 잘 안 되면: 홈 화면의 덕킵 아이콘을 지우고, Safari에서 로그인한 뒤 다시 홈 화면에 추가해 주세요. 로그인한 채로 추가하면 홈
          화면 덕킵도 로그인된 상태로 시작해요(iOS 17.2 이상).
        </p>
      ) : null}
      <Button href={loginHref} isFullWidth>
        로그인하기
      </Button>
    </section>
  );
}

function DeniedGuide({ env }: { env: BrowserEnv }) {
  let how: React.ReactNode;
  if (env.platform === "ios") {
    how = (
      <>
        아이폰 <b>설정 → 알림 → Duckeep</b>에서 알림 허용을 켜 주세요.
      </>
    );
  } else if (env.androidBrowser === "samsung") {
    how = (
      <>
        삼성 인터넷 <b>메뉴(≡) → 설정 → 사이트 및 다운로드 → 사이트 권한 → 알림</b>에서 duckeep.com을 허용해 주세요.
      </>
    );
  } else if (env.platform === "android") {
    how = (
      <>
        주소창 왼쪽 아이콘을 누르고 <b>권한 → 알림</b>을 허용해 주세요.
      </>
    );
  } else {
    how = (
      <>
        주소창 왼쪽 자물쇠(또는 설정) 아이콘을 누르고 <b>알림</b>을 허용한 뒤 새로고침해 주세요.
      </>
    );
  }
  return <Banner tone="warning" title="이 기기에서 덕킵 알림이 막혀 있어요" description={how} />;
}

type Status = "checking" | "off" | "on";

function PushPanel({ env, fandomTags }: { env: BrowserEnv; fandomTags: FandomTag[] }) {
  const { userId } = useMember();
  const [status, setStatus] = useState<Status>("checking");
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [permission, setPermission] = useState(env.permission);
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefs] = useState<{ briefing: boolean; soon: boolean; fresh: boolean }>({ briefing: true, soon: true, fresh: true });
  const favorites = favoriteTags.useList().length;
  const saved = savedSchedules.useList().length;

  // 이미 켜 둔 기기면 서버에 다시 알려 둔다(다른 계정으로 로그인했을 때 이 계정으로 옮기도록)
  useEffect(() => {
    let alive = true;
    (async () => {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (!alive) return;
      if (sub && Notification.permission === "granted") {
        setEndpoint(sub.endpoint);
        setStatus("on");
        void fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: sub.toJSON(), device: deviceOf(env) }),
        });
      } else {
        setStatus("off");
      }
    })();
    return () => {
      alive = false;
    };
  }, [env]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    browserClient()
      .from("notification_settings")
      .select("briefing, soon, fresh")
      .maybeSingle()
      .then(({ data }) => {
        if (alive && data) setPrefs({ briefing: data.briefing, soon: data.soon, fresh: data.fresh });
      });
    return () => {
      alive = false;
    };
  }, [userId]);

  async function sendTest(target: string) {
    const res = await fetch("/api/push/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: target }),
    });
    toast.show(res.ok ? { message: "시험 알림을 보냈어요", icon: "success" } : { message: "알림을 보내지 못했어요. 잠시 뒤 다시 해 주세요" });
  }

  async function turnOn() {
    setBusy(true);
    try {
      // 아이폰은 버튼을 누른 그 순간에 권한을 물어야 해서 가장 먼저 묻는다
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") return;
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUSH_PUBLIC_KEY) }));
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON(), device: deviceOf(env) }),
      });
      if (!res.ok) throw new Error("save");
      setEndpoint(sub.endpoint);
      setStatus("on");
      await sendTest(sub.endpoint);
    } catch {
      toast.show({ message: "알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요" });
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setEndpoint(null);
      setStatus("off");
      toast.show({ message: "이 기기 알림을 껐어요", icon: "success" });
    } finally {
      setBusy(false);
    }
  }

  async function savePref(key: "briefing" | "soon" | "fresh", value: boolean) {
    if (!userId) return;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    const { error } = await browserClient().from("notification_settings").upsert({ user_id: userId, ...next });
    if (error) {
      setPrefs(prefs);
      toast.show({ message: "저장하지 못했어요. 다시 해 주세요" });
    }
  }

  // 알림이 막혀 있어도 아래 설정(관심 작품·알림 종류)은 보여 준다. 알림함에는 그대로 쌓이고, 허용하면 바로 이어진다
  if (status === "checking" && permission !== "denied") return null;

  return (
    <div className={styles.panel}>
      {permission === "denied" ? (
        <DeniedGuide env={env} />
      ) : status === "on" ? (
        <Banner tone="success" title="이 기기에서 알림을 받고 있어요" />
      ) : (
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>관심 작품 일정을 놓치지 않게 알려 드려요</h2>
          <ul className={styles.points}>
            <li>
              <b>새 일정 알림</b> 관심 작품에 새 일정이 올라오면 바로
            </li>
            <li>
              <b>아침 9시 브리핑</b> 오늘 열리는 일정, 저장한 팝업·전시는 마감 3일 전과 마감 날도
            </li>
            <li>
              <b>10분 전 알림</b> 판매 시작·예매·선착순처럼 시작 시각이 있는 일정
            </li>
          </ul>
          <Button onPress={turnOn} isPending={busy} iconStart={<BellIcon />} isFullWidth>
            이 기기에서 알림 켜기
          </Button>
        </section>
      )}

      {/* 알림은 관심 작품·저장한 일정 기준이라, 여기서 바로 고를 수 있게 한다 */}
      {favorites + saved === 0 ? (
        <Banner
          tone="info"
          title="아직 알려 드릴 작품이 없어요"
          description="관심 작품을 고르면 그 작품의 새 일정과 오늘 일정을 알려 드려요."
          action={<FavoritePicker tags={fandomTags} label="관심 작품 고르기" />}
        />
      ) : (
        <div className={styles.favRow}>
          <p className={styles.caption}>
            관심 작품 {favorites}개 · 저장한 일정 {saved}개를 기준으로 알려 드려요.
          </p>
          <FavoritePicker tags={fandomTags} label="관심 작품 바꾸기" />
        </div>
      )}

      <section className={styles.card} aria-labelledby="kinds-title">
        <h2 id="kinds-title" className={styles.cardTitle}>
          받을 알림
        </h2>
        <p className={styles.caption}>내 계정의 모든 기기에 같이 적용돼요.</p>
        <Switch isSelected={prefs.fresh} onChange={(v) => void savePref("fresh", v)} description="관심 작품에 새 일정이 올라오면 바로. 밤 10시 이후에 올라온 건 아침 브리핑에 같이 넣어요">
          새 일정 알림
        </Switch>
        <Switch isSelected={prefs.briefing} onChange={(v) => void savePref("briefing", v)} description="매일 아침 9시, 오늘 열리는 일정과 저장한 일정의 마감 소식을 한 번에">
          아침 브리핑
        </Switch>
        <Switch isSelected={prefs.soon} onChange={(v) => void savePref("soon", v)} description="시작 시각이 있는 일정이 10분 뒤 시작할 때. 밤 10시~아침 9시에는 저장하면서 알림 받기를 고른 일정만">
          10분 전 알림
        </Switch>
      </section>

      {status === "on" && endpoint ? (
        <div className={styles.actions}>
          <TextButton onPress={() => void sendTest(endpoint)} variant="neutral">
            시험 알림 보내기
          </TextButton>
          <TextButton onPress={() => void turnOff()} variant="neutral">
            이 기기 알림 끄기
          </TextButton>
        </div>
      ) : null}
    </div>
  );
}
