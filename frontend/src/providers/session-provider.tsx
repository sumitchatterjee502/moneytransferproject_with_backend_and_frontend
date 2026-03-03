"use client";

import { SessionProvider, type SessionProviderProps } from "next-auth/react";
import React from "react";

type Props = React.PropsWithChildren<
  Pick<SessionProviderProps, "refetchInterval" | "refetchOnWindowFocus" | "basePath">
>;

export function AuthSessionProvider({ children, ...props }: Props) {
  return <SessionProvider {...props}>{children}</SessionProvider>;
}
