export interface AnalyticsWindow {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  bdcGa4Initialized?: Record<string, boolean>;
}

/** The config command supplies GA's natural initial page_view, once per document. */
export function initializeGoogleAnalytics(
  browser: AnalyticsWindow,
  id: string,
  allowed: boolean,
): void {
  if (!allowed || !id) return;

  browser.dataLayer ??= [];
  browser.gtag ??= function () {
    // gtag's command queue uses Arguments objects, not synthetic events.
    // eslint-disable-next-line prefer-rest-params -- gtag expects its standard Arguments queue entries.
    browser.dataLayer!.push(arguments);
  };
  browser.bdcGa4Initialized ??= {};
  if (browser.bdcGa4Initialized[id]) {
    // Re-accepting after an opt-out resumes storage without another config.
    browser.gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }
  browser.bdcGa4Initialized[id] = true;
  browser.gtag("js", new Date());
  browser.gtag("config", id);
}
