"use client";

import Script from "next/script";
import type { ReactElement } from "react";
import { useConsent } from "@/components/consent/useConsent";
import { getConsentStatus, isAnalyticsAllowed } from "@/lib/consent";
import { initializeGoogleAnalytics } from "./initializeGoogleAnalytics";

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;

/** Load only after hydration and when the configured consent mode permits it. */
export function GoogleAnalytics(): ReactElement | null {
  const { analyticsAllowed } = useConsent();

  if (!GA4_ID || !analyticsAllowed) {
    return null;
  }

  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
      strategy="afterInteractive"
      onReady={() => {
        // Brief 923608 browser.analytics: tie initialization to the loaded tag,
        // including cached-script remounts. A late load must recheck consent
        // and primary-route isolation, rather than trust its render's closure.
        const path = window.location.pathname;
        initializeGoogleAnalytics(
          window,
          GA4_ID,
          isAnalyticsAllowed(getConsentStatus()) &&
            path !== "/lp" && !path.startsWith("/lp/"),
        );
      }}
    />
  );
}
