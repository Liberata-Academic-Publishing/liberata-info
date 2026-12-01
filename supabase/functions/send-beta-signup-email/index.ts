// Emails the team whenever someone requests early access on the beta signup page.
//
// Triggered by a Postgres trigger on beta_signups (see the migration in
// supabase/migrations), NOT by the browser — the Resend API key must never
// reach the client bundle, and the row is written before this runs, so a
// Resend outage loses the notification but never the signup itself.
//
// Uses the same project secrets as send-contact-email, so nothing new needs
// setting:
//   RESEND_API_KEY          Resend API key (a send-scoped key is enough)
//   RESEND_FROM_EMAIL       verified Resend sender, e.g. noreply@liberata.info
//   CONTACT_WEBHOOK_SECRET  shared with the trigger so the endpoint isn't open to the world
// Recipients, first one set wins:
//   BETA_SIGNUP_TO_EMAILS   comma-separated, only if signups should go somewhere else
//   CONTACT_TO_EMAILS       the contact form's list
//   otherwise the two team inboxes below

const DEFAULT_RECIPIENTS = ["liberata@duke.edu", "academia.liberata@gmail.com"];

// RESEND_FROM_EMAIL may be a bare address or already carry a display name.
// Same handling as send-contact-email and the platform app's lib/resend.ts.
function formatFrom(fromEmail: string): string {
  const trimmed = fromEmail.trim();
  return trimmed.includes("<") ? trimmed : `Liberata <${trimmed}>`;
}

function parseRecipients(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
}

type BetaSignupRecord = {
  id?: string;
  created_at?: string;
  first_name?: string;
  last_name?: string;
  institution?: string;
  institutional_email?: string;
  discipline?: string | null;
  orcid?: string | null;
  publish_timeframe_months?: number | null;
  oa_challenges?: string | null;
  interest?: string | null;
  interest_other?: string | null;
  heard_about?: string | null;
};

// Every field is visitor-supplied and goes into an HTML email — escape it, or
// a submission containing markup renders as live HTML in the team's inbox.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Mail header values: strip CR/LF so crafted input can't attempt header
// injection, and cap the length so long input doesn't wreck the inbox list.
function headerSafe(value: string, max: number): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

type Field = [label: string, value: string | null | undefined];

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const expectedSecret = Deno.env.get("CONTACT_WEBHOOK_SECRET");
  if (!expectedSecret || req.headers.get("x-webhook-secret") !== expectedSecret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const apiKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");
  if (!apiKey || !fromEmail) {
    console.error("Missing RESEND_API_KEY or RESEND_FROM_EMAIL");
    return new Response("Server not configured", { status: 500 });
  }

  const betaRecipients = parseRecipients(Deno.env.get("BETA_SIGNUP_TO_EMAILS"));
  const contactRecipients = parseRecipients(Deno.env.get("CONTACT_TO_EMAILS"));
  const recipients = betaRecipients.length
    ? betaRecipients
    : contactRecipients.length
      ? contactRecipients
      : DEFAULT_RECIPIENTS;

  let record: BetaSignupRecord;
  try {
    const payload = await req.json();
    record = payload.record ?? payload;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const name =
    [record.first_name, record.last_name].map((part) => part?.trim()).filter(Boolean).join(" ") ||
    "(no name)";
  const institution = record.institution?.trim() || "";
  const email = record.institutional_email?.trim() || "";
  const orcid = record.orcid?.trim() || "";
  const interest =
    record.interest === "Other" && record.interest_other
      ? `Other: ${record.interest_other}`
      : record.interest;

  const fields: Field[] = [
    ["Name", name],
    ["Email", email],
    ["Institution", institution],
    ["Discipline", record.discipline],
    ["ORCID", orcid],
    ["Interest", interest],
    ["Heard about us", record.heard_about],
    [
      "Publishing within",
      record.publish_timeframe_months != null ? `${record.publish_timeframe_months} months` : null,
    ],
    ["Submitted", record.created_at],
  ];
  const painPoint = record.oa_challenges?.trim() || "";

  const rows = fields
    .filter(([, value]) => value)
    .map(([label, value]) => {
      const cell =
        label === "ORCID" && /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(value!)
          ? `<a href="https://orcid.org/${value}">${escapeHtml(value!)}</a>`
          : escapeHtml(value!);
      return `<tr>
    <td style="padding:4px 12px 4px 0;color:#6b7280;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>
    <td style="padding:4px 0;color:#111827">${cell}</td>
  </tr>`;
    })
    .join("");

  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.5">
    <p style="margin:0 0 16px;color:#111827">New early access request from <strong>${escapeHtml(name)}</strong>.</p>
    <table style="border-collapse:collapse;margin-bottom:16px">${rows}</table>
    ${
      painPoint
        ? `<p style="margin:0 0 8px;color:#6b7280">Open access pain point</p>
    <div style="white-space:pre-wrap;padding:12px 16px;background:#f9fafb;border-left:3px solid #d1d5db;color:#111827">${escapeHtml(painPoint)}</div>`
        : ""
    }
  </div>`;

  const text = [
    `New early access request from ${name}.`,
    "",
    ...fields.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
    ...(painPoint ? ["", "Open access pain point:", painPoint] : []),
  ].join("\n");

  const subjectName = headerSafe(name, 80);
  const subjectInstitution = headerSafe(institution, 80);
  const body: Record<string, unknown> = {
    from: formatFrom(fromEmail),
    to: recipients,
    subject: `Liberata beta signup — ${subjectName}${subjectInstitution ? ` (${subjectInstitution})` : ""}`,
    html,
    text,
  };
  // So hitting reply in the inbox goes to the person who signed up
  if (email) body.reply_to = email;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("Resend rejected the send", res.status, detail);
    return new Response(`Resend error: ${res.status}`, { status: 502 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
