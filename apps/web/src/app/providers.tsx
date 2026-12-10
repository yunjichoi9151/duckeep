"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { RouterProvider } from "react-aria-components";
import { ToastProvider } from "@otbon/react";

// 옷본 컴포넌트의 링크(Card·Tag·ListItem·TextButton의 href)는 react-aria가 그린다.
// RouterProvider로 Next 라우터를 넘겨 주면 페이지 전체를 다시 불러오지 않고 Next 방식으로 이동한다.
declare module "react-aria-components" {
  interface RouterConfig {
    routerOptions: NonNullable<Parameters<ReturnType<typeof useRouter>["push"]>[1]>;
  }
}

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <RouterProvider navigate={router.push}>
      <ToastProvider>{children}</ToastProvider>
    </RouterProvider>
  );
}
