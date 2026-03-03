import type { Metadata } from "next";
import { ReduxProvider } from "@/providers/redux-provider";
import { AuthSessionProvider } from "@/providers/session-provider";
import { ToastProvider } from "@/providers/toast-provider";
import React from "react";
import LoadingOverlay from "@/providers/loading-overlay";
//import SessionExpiryToast from "./component/common/SessionExpiryToast";;

import "./globals.css";
import SessionExpiryManager from "./component/common/SessionExpiryManager";
import InactivityTimeout from "./component/common/InactivityTimeout";

export const metadata: Metadata = {
  title: "Senditto",
  description: "Senditto",
  // Add external stylesheets here
  other: {
    'stylesheet': 'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.0/css/all.min.css'
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Kumbh+Sans:wght@100..900&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.0/css/all.min.css"
        />
      </head>
      <body>
        <ReduxProvider>
        <AuthSessionProvider refetchInterval={0} refetchOnWindowFocus={false}>
          <SessionExpiryManager />
          <InactivityTimeout />
            <React.Suspense fallback={<LoadingOverlay />}>
              {children}
            </React.Suspense>
            <ToastProvider />
            <LoadingOverlay />
          </AuthSessionProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}