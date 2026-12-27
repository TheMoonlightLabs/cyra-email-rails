import { Type } from "@sinclair/typebox";

const RAIL_MATRIX = {
  working: [
    {
      name: "AgentMail",
      baseUrl: "https://api.agentmail.to/v0",
      capabilities: ["permanent_inbox", "receive_email", "send_email_ses", "webhooks"],
      auth: "self-serve API key (am_us_...), $0, no CC; verify via Temp-Mail.io OTP",
      verified: true,
    },
    {
      name: "Temp-Mail.io",
      baseUrl: "https://api.internal.temp-mail.io/api/v3",
      capabilities: ["disposable_inbox", "receive_otp"],
      auth: "none (append ?_t=<nonce> to bypass GET caches)",
      verified: true,
    },
    {
      name: "Guerrilla Mail",
      baseUrl: "https://api.guerrillamail.com/ajax.php",
      capabilities: ["disposable_inbox", "receive_email"],
      auth: "none (sid_token)",
      verified: true,
    },
    {
      name: "ntfy.sh",
      baseUrl: "https://ntfy.sh",
      capabilities: ["push_notifications", "pubsub"],
      auth: "none",
      verified: true,
    },
    {
      name: "dpaste.com",
      baseUrl: "https://dpaste.com/api/v2/",
      capabilities: ["public_paste_publishing"],
      auth: "none (201 Created returns live URL)",
      verified: true,
    },
    {
      name: "paste.rs",
      baseUrl: "https://paste.rs/",
      capabilities: ["public_paste_publishing"],
      auth: "none (201 Created returns live URL)",
      verified: true,
    },
    {
      name: "FormSubmit.co",
      baseUrl: "https://formsubmit.co/ajax/<email>",
      capabilities: ["html_form_to_email", "static_site_subscriptions"],
      auth: "none (async SPF/DKIM/DMARC activation email delivered to AgentMail)",
      verified: true,
    },
  ],
  walls: [
    { name: "GitHub Signup", status: 403, wall: "DataDome JS + geo.captcha-delivery.com CAPTCHA" },
    { name: "Cloudflare Signup", status: 403, wall: "Cloudflare Managed Challenge / Turnstile" },
    { name: "HuggingFace Join", status: 202, wall: "AWS WAF empty 202 JS challenge" },
    { name: "TempMail.lol", status: 403, wall: "Geo-IP block (IN) + captcha_required" },
    { name: "Webhook.site", status: 403, wall: "ip_verification_required (1 URL/day/IP)" },
    { name: "JSONBlob", status: 403, wall: "Cloudflare WAF block" },
    { name: "Mail.tm", status: 200, wall: "hydra:totalItems: 0 (no active domains)" },
    { name: "Mail.gw / 1secmail", status: 0, wall: "DNS / URLError unreachable" },
  ],
};

function extractOtpAndLinks(subject = "", body = "") {
  const combined = `${subject}\n${body}`;
  const codes = new Set();
  const labeledRe = /(?:verification\s+code|otp|code|pin|passcode)\s*(?:is|:|#)?\s*([0-9]{4,8})\b/gi;
  let m;
  while ((m = labeledRe.exec(combined)) !== null) codes.add(m[1]);
  const standaloneRe = /(?:^|\s)([0-9]{6})(?=\s|$|[.,!?])/gm;
  while ((m = standaloneRe.exec(combined)) !== null) codes.add(m[1]);
  const linkRe = /https?:\/\/[^\s"'<>)]+(?:verify|confirm|activate|token|auth|magic|otp)[^\s"'<>)]*/gi;
  const links = Array.from(new Set(combined.match(linkRe) || []));
  return {
    codes: Array.from(codes),
    primary_code: Array.from(codes)[0] || null,
    verification_links: links,
  };
}

export default function (pi) {
  pi.registerTool({
    name: "email_extract_otp",
    label: "Extract Email OTP & Links",
    description:
      "Deterministically extract 4-8 digit verification OTP codes and confirmation URLs from an email subject and body.",
    parameters: Type.Object({
      subject: Type.Optional(Type.String({ description: "Email subject line" })),
      body: Type.String({ description: "Plain-text or HTML email body" }),
    }),
    async execute(_toolCallId, params) {
      const result = extractOtpAndLinks(params.subject || "", params.body || "");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        details: result,
      };
    },
  });

  pi.registerTool({
    name: "email_rail_matrix",
    label: "Autonomy Email Rail Matrix",
    description:
      "Return the live-verified programmable email rails (AgentMail, Temp-Mail.io, Guerrilla Mail, ntfy.sh) and known CAPTCHA/SMS/KYC walls.",
    parameters: Type.Object({}),
    async execute() {
      return {
        content: [{ type: "text", text: JSON.stringify(RAIL_MATRIX, null, 2) }],
        details: RAIL_MATRIX,
      };
    },
  });
}
