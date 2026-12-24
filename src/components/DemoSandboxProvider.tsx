"use client";

import { useEffect, useLayoutEffect } from "react";
import {
  installDemoFetchInterceptor,
  uninstallDemoFetchInterceptor,
} from "@/lib/demoSandbox";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function DemoSandboxProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useIsomorphicLayoutEffect(() => {
    installDemoFetchInterceptor();
    return () => {
      uninstallDemoFetchInterceptor();
    };
  }, []);

  return <>{children}</>;
}
