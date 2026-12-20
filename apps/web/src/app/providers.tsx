"use client";

import { Suspense, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { I18nProvider } from "react-aria-components";
import { RouterProvider, ToastProvider } from "@otbon/react";
import { AccountSync } from "@/components/member/account-sync";
import { SavedPrune } from "@/components/member/saved-prune";
import { ErrorReporter } from "@/components/error-reporter";
import { InstallBanner } from "@/components/install/install-banner";
import { InstallCapture } from "@/components/install/install-capture";
import { MEMBERS_ENABLED } from "@/lib/login-config";
import { VersionWatcher } from "@/components/version-watcher";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { NavProgress, startNavProgress } from "@/components/nav-progress";

// 옷본 컴포넌트의 링크(Card·Tag·ListItem·TextButton의 href)는 react-aria가 그린다.
// 옷본이 내보내는 RouterProvider로 Next 라우터를 넘겨 주면 페이지 전체를 다시 불러오지 않고 Next 방식으로 이동한다.
// 링크에 Next 이동 옵션(scroll 등)을 넘길 수 있게 타입만 넓힌다(react-aria-components는 타입 때문에 직접 의존)
declare module "react-aria-components" {
  interface RouterConfig {
    routerOptions: NonNullable<Parameters<ReturnType<typeof useRouter>["push"]>[1]>;
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    // 날짜·시간 입력은 브라우저 언어를 따라가서, 한국어 사이트답게 늘 한국어 표기(2026. 12. 12. · 오전 11:00)로 고정한다
    <I18nProvider locale="ko-KR">
      <RouterProvider
        navigate={(href, opts) => {
          startNavProgress();
          router.push(href, opts);
        }}
      >
        <ToastProvider>
          {children}
          {MEMBERS_ENABLED ? <AccountSync /> : null}
          <SavedPrune />
          <PullToRefresh />
          <InstallCapture />
          <ErrorReporter />
          {/* 주소(usePathname)를 읽으므로, 미리 그려 두는 화면(주소가 정해지지 않은 [id] 화면 등)을 막지 않게 따로 감싼다.
              브라우저에서만 뜨는 카드라 기다리는 동안 보여 줄 것은 없다 */}
          <Suspense fallback={null}>
            <InstallBanner />
          </Suspense>
          <Suspense fallback={null}>
            <VersionWatcher />
          </Suspense>
          <Suspense fallback={null}>
            <NavProgress />
          </Suspense>
        </ToastProvider>
      </RouterProvider>
    </I18nProvider>
  );
}
