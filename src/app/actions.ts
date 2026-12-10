"use server";

import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";
import nodemailer, { type SendMailOptions } from "nodemailer";
import { company } from "@/lib/content";
import { SITE_URL } from "@/lib/seo";

export type LeadState = { status: "idle" | "ok" | "error"; message?: string };

/** Fields of both forms: the general enquiry and the dealer application. Anything else is ignored. */
const FIELDS = {
  name: "Imię i nazwisko",
  company: "Firma",
  position: "Stanowisko",
  nip: "NIP",
  address: "Adres siedziby",
  website: "Strona internetowa",
  email: "E-mail",
  phone: "Telefon",
  model: "Temat / model",
  experience: "Doświadczenie w branży",
  vehicles: "Interesujące kategorie",
  region: "Obszar działalności",
  message: "Wiadomość",
} as const;

/** Where the lead came from, filled in by the browser: page, referrer and UTM tags of the first visit. */
const TRACKING = {
  page: "Strona formularza",
  landing: "Strona wejścia",
  referrer: "Skąd przyszedł",
  utm_source: "utm_source",
  utm_medium: "utm_medium",
  utm_campaign: "utm_campaign",
  utm_term: "utm_term",
  utm_content: "utm_content",
  gclid: "gclid (Google Ads)",
} as const;

/** The browser sends paths like /kontakt; the lead e-mail shows them as clickable addresses. */
const absolute = (path: string) => (path.startsWith("/") ? SITE_URL + path : path);

/** Network errors worth another try; anything else (bad password, rejected sender) fails at once. */
const TRANSIENT = new Set(["EBUSY", "EAI_AGAIN", "ETIMEDOUT", "ECONNRESET", "ECONNECTION", "ESOCKET", "EDNS", "ENOTFOUND"]);

/** IPv4 of the SMTP host from public resolvers, or null to let nodemailer resolve it itself. */
async function resolveHost(host: string): Promise<string | null> {
  if (isIP(host)) return host;
  try {
    const resolver = new Resolver({ timeout: 3000, tries: 2 });
    resolver.setServers(["1.1.1.1", "8.8.8.8"]);
    const [ip] = await resolver.resolve4(host);
    return ip ?? null;
  } catch (e) {
    console.error(`[lead] DNS for ${host} failed: ${(e as { code?: string }).code ?? (e as Error).message}`);
    return null;
  }
}

const clean = (v: FormDataEntryValue | null, max = 2000) =>
  typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max) : "";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function sendLead(_prev: LeadState, form: FormData): Promise<LeadState> {
  // Honeypot: real visitors never see or fill this field
  if (clean(form.get("fax"))) return { status: "ok" };
  // Bots submit instantly; people need at least a few seconds
  const started = Number(form.get("started"));
  if (Number.isFinite(started) && started > 0 && Date.now() - started < 3000) return { status: "ok" };

  const kind = clean(form.get("kind"), 40) === "dealer" ? "dealer" : "kontakt";
  const data: [string, string][] = [];
  for (const [key, label] of Object.entries(FIELDS)) {
    const values = form.getAll(key).map((v) => clean(v, key === "message" ? 5000 : 300)).filter(Boolean);
    if (values.length) data.push([label, values.join(", ")]);
  }
  const get = (label: string) => data.find(([l]) => l === label)?.[1] ?? "";

  const name = get(FIELDS.name);
  const email = get(FIELDS.email);
  const phone = get(FIELDS.phone);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  // E-mail or phone: the test drive form on /212 asks for a phone and leaves the e-mail optional
  if (!name || (email && !emailOk) || (!emailOk && phone.replace(/\D/g, "").length < 9)) {
    return { status: "error", message: "Podaj imię i nazwisko oraz poprawny adres e-mail lub telefon." };
  }
  if (kind === "dealer" && (!get(FIELDS.company) || !get(FIELDS.phone))) {
    return { status: "error", message: "Podaj nazwę firmy i telefon kontaktowy." };
  }
  if (form.get("consent") !== "on") {
    return { status: "error", message: "Zaznacz zgodę na przetwarzanie danych." };
  }

  const tracking = Object.entries(TRACKING)
    .map(([k, label]) => {
      const v = clean(form.get(k), 500);
      return [`[źródło] ${label}`, k === "page" || k === "landing" ? absolute(v) : v] as [string, string];
    })
    .filter(([, v]) => v);
  const subject =
    kind === "dealer"
      ? `Zgłoszenie dealerskie: ${get(FIELDS.company)} (${name})`
      : `Zapytanie ze strony: ${get(FIELDS.model) || "kontakt"} (${name})`;
  const rows = [...data, ...tracking];
  const text = rows.map(([l, v]) => `${l}: ${v}`).join("\n");
  const html = `<table cellpadding="6" style="border-collapse:collapse;font:14px sans-serif">${rows
    .map(([l, v]) => {
      const cell = /^https?:\/\/\S+$/.test(v) ? `<a href="${escapeHtml(v)}">${escapeHtml(v)}</a>` : escapeHtml(v).replace(/\n/g, "<br>");
      return `<tr><td style="color:#666;vertical-align:top">${escapeHtml(l)}</td><td>${cell}</td></tr>`;
    })
    .join("")}</table>`;

  // Values pasted into the Vercel dashboard often carry a stray space or newline
  const env = (k: string) => process.env[k]?.trim() || undefined;
  const SMTP_HOST = env("SMTP_HOST");
  const SMTP_PORT = env("SMTP_PORT");
  const SMTP_USER = env("SMTP_USER");
  const SMTP_PASS = process.env.SMTP_PASS;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.error("[lead] SMTP is not configured; lead NOT delivered:\n" + subject + "\n" + text);
    return {
      status: "error",
      message: `Formularz chwilowo nie działa. Napisz do nas na ${company.email}.`,
    };
  }

  const port = Number(SMTP_PORT ?? 465);
  const fromAddress = env("LEADS_FROM") ?? SMTP_USER;
  const smtp = { host: SMTP_HOST, port, user: SMTP_USER, pass: SMTP_PASS };

  try {
    await deliver(smtp, {
      from: { name: "Strona BAW Automotive", address: fromAddress },
      to: env("LEADS_TO") ?? company.email,
      ...(emailOk ? { replyTo: { name, address: email } } : {}),
      subject,
      text,
      html,
    });
  } catch (e) {
    console.error("[lead] sending failed", e, "\n" + subject + "\n" + text);
    return { status: "error", message: `Nie udało się wysłać. Spróbuj ponownie albo napisz na ${company.email}.` };
  }

  // Thank-you copy for the visitor; a failure here is only logged, the lead itself is already delivered
  if (emailOk) {
    try {
      await deliver(smtp, confirmation({ kind, name, email, from: fromAddress, data }));
    } catch (e) {
      console.error("[lead] confirmation to the visitor failed", e);
    }
  }
  return { status: "ok" };
}

type Smtp = { host: string; port: number; user: string; pass: string };

/** Sends one message, retrying network errors; a rejected login or address fails at once. */
async function deliver(smtp: Smtp, mail: SendMailOptions) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      // Vercel functions sometimes fail the system lookup (getaddrinfo EBUSY / EAI_AGAIN),
      // so resolve the host over public DNS ourselves and keep the name for TLS
      const ip = await resolveHost(smtp.host);
      const transport = nodemailer.createTransport({
        host: ip ?? smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        auth: { user: smtp.user, pass: smtp.pass },
        tls: { servername: smtp.host },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });
      await transport.sendMail(mail);
      return;
    } catch (e) {
      lastError = e;
      const code = (e as { code?: string }).code ?? "";
      console.error(`[lead] attempt ${attempt} via ${smtp.host}:${smtp.port} failed: ${code} ${(e as Error).message}`);
      if (!TRANSIENT.has(code) && !/getaddrinfo/.test((e as Error).message)) break;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw lastError;
}

/** Fields the visitor typed freely are left out of the copy, so the form can't be used to mail arbitrary text to others. */
const NOT_ECHOED: string[] = [FIELDS.message, FIELDS.experience];

/**
 * The automatic reply to the visitor: the same words the form shows after sending, plus a summary of the
 * submitted fields. Replies go to the office mailbox.
 */
function confirmation({ kind, name, email, from, data }: {
  kind: "dealer" | "kontakt";
  name: string;
  email: string;
  from: string;
  data: [string, string][];
}): SendMailOptions {
  const topic = data.find(([l]) => l === FIELDS.model)?.[1] ?? "";
  const note = data.find(([l]) => l === FIELDS.message)?.[1] ?? "";
  let lead = "Otrzymaliśmy Twoją wiadomość. Odezwiemy się najszybciej, jak to możliwe.";
  let subject = "Dziękujemy za wiadomość – BAW Automotive";
  const city = topic.match(/^Powiadomienie o otwarciu: (.+)$/)?.[1];
  const testDrive = topic.match(/^212 [A-Z]\d+: (.+)$/)?.[1];
  if (city) {
    lead = `Zapisaliśmy Cię. Damy znać, gdy salon BAW w mieście ${city} będzie gotowy.`;
    subject = "Zapisaliśmy Cię na powiadomienie o otwarciu salonu – BAW Automotive";
  } else if (testDrive) {
    const slot = note.match(/^Preferowany termin: (.+)$/)?.[1];
    lead = `Zgłoszenie przyjęte. ${testDrive}${slot ? `, termin: ${slot.toLowerCase()}` : ""}. Doradca oddzwoni, żeby potwierdzić szczegóły.`;
    subject = "Zgłoszenie jazdy próbnej przyjęte – BAW Automotive";
  } else if (kind === "dealer") {
    subject = "Dziękujemy za zgłoszenie dealerskie – BAW Automotive";
  }

  const rows = data.filter(([l]) => !NOT_ECHOED.includes(l));
  const sign = `Zespół BAW Automotive\n${company.street}, ${company.city}\n${company.email}`;
  const text = [
    `Dzień dobry ${name},`,
    "",
    `Dziękujemy! ${lead}`,
    "",
    "Przesłane dane:",
    ...rows.map(([l, v]) => `${l}: ${v}`),
    "",
    "Jeśli chcesz coś dodać, po prostu odpowiedz na tego maila.",
    "",
    sign,
  ].join("\n");
  const html = `<div style="font:15px/1.5 sans-serif;color:#222">
<p>Dzień dobry ${escapeHtml(name)},</p>
<p><strong>Dziękujemy!</strong> ${escapeHtml(lead)}</p>
<p style="margin-top:24px;color:#666">Przesłane dane:</p>
<table cellpadding="6" style="border-collapse:collapse;font:14px sans-serif">${rows
    .map(([l, v]) => `<tr><td style="color:#666;vertical-align:top">${escapeHtml(l)}</td><td>${escapeHtml(v)}</td></tr>`)
    .join("")}</table>
<p style="margin-top:24px">Jeśli chcesz coś dodać, po prostu odpowiedz na tego maila.</p>
<p>${escapeHtml(sign).replace(/\n/g, "<br>")}</p>
</div>`;

  return {
    from: { name: "BAW Automotive", address: from },
    to: { name, address: email },
    replyTo: company.email,
    subject,
    text,
    html,
  };
}
