import { track } from "@vercel/analytics";

/**
 * A lead form was sent and accepted by the server: the site's main conversion.
 * Counted in Vercel Web Analytics (custom event "Lead") and pushed to `window.dataLayer` as `generate_lead`,
 * so Google Tag Manager / GA4 / Google Ads can pick it up once they are added behind the cookie banner.
 * Neither call sends anything personal: only the form type, the topic chosen and the page.
 */
export function trackLead(data: { form: string; model?: string; page: string }) {
  try {
    track("Lead", { form: data.form, model: data.model || null, page: data.page });
    const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
    (w.dataLayer ??= []).push({ event: "generate_lead", form_type: data.form, lead_model: data.model ?? "", page_path: data.page });
  } catch {
    // analytics must never break the form
  }
}
