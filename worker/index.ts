interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  RESEND_API_KEY?: string;
  REFLECTION_TO_EMAIL?: string;
  REFLECTION_FROM_EMAIL?: string;
}

interface ReflectionPayload {
  name: string;
  rating: number;
  favoriteChapter: string;
  message: string;
}

const MAX_NAME_LEN = 80;
const MAX_CHAPTER_LEN = 80;
const MAX_MESSAGE_LEN = 2000;

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function validate(body: unknown): { data?: ReflectionPayload; error?: string } {
  if (!body || typeof body !== "object") {
    return { error: "Invalid request payload." };
  }
  const c = body as Record<string, unknown>;
  const name = typeof c.name === "string" ? c.name.trim() : "";
  const favoriteChapter = typeof c.favoriteChapter === "string" ? c.favoriteChapter.trim() : "";
  const message = typeof c.message === "string" ? c.message.trim() : "";
  const rating = Number(c.rating);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Select a rating between 1 and 5." };
  }
  if (!name || name.length > MAX_NAME_LEN) {
    return { error: `Enter a name (1–${MAX_NAME_LEN} characters).` };
  }
  if (!favoriteChapter || favoriteChapter.length > MAX_CHAPTER_LEN) {
    return { error: "Choose a valid favourite chapter." };
  }
  if (message.length < 6 || message.length > MAX_MESSAGE_LEN) {
    return { error: `Write between 6 and ${MAX_MESSAGE_LEN} characters.` };
  }
  return { data: { name, rating, favoriteChapter, message } };
}

async function handleReflection(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return json({ sent: false, error: "Method not allowed." }, 405);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return json({ sent: false, error: "Malformed JSON body." }, 400);
  }

  const { data, error } = validate(rawBody);
  if (!data) return json({ sent: false, error }, 400);

  const apiKey = env.RESEND_API_KEY?.trim();
  const toEmail = env.REFLECTION_TO_EMAIL?.trim();
  const fromEmail = env.REFLECTION_FROM_EMAIL?.trim() || "ENTROPY <onboarding@resend.dev>";

  if (!apiKey || !toEmail) {
    return json(
      {
        sent: false,
        error:
          "Email delivery is not configured on Cloudflare yet. Add RESEND_API_KEY and REFLECTION_TO_EMAIL Worker secrets.",
      },
      503,
    );
  }

  const stars = "★".repeat(data.rating) + "☆".repeat(5 - data.rating);
  const safeName = escapeHtml(data.name);
  const safeChapter = escapeHtml(data.favoriteChapter);
  const safeMessage = escapeHtml(data.message).replaceAll("\n", "<br />");
  const timestamp = new Date().toISOString();

  const html = `
    <div style="background:#050406;color:#f4ecda;font-family:Georgia,serif;padding:32px;border:1px solid #d4a94d44;max-width:580px;">
      <p style="font-family:monospace;font-size:11px;letter-spacing:0.22em;color:#f5cf72;text-transform:uppercase;margin:0 0 12px;">
        ENTROPY · NEW REFLECTION
      </p>
      <h1 style="font-size:26px;font-weight:500;margin:0 0 18px;color:#fff7e6;">
        ${stars} (${data.rating}/5)
      </h1>
      <p style="margin:0 0 6px;font-family:monospace;font-size:12px;color:#d6c6a2;">
        <strong>From:</strong> ${safeName}
      </p>
      <p style="margin:0 0 18px;font-family:monospace;font-size:12px;color:#d6c6a2;">
        <strong>Favourite Chapter:</strong> ${safeChapter}
      </p>
      <blockquote style="margin:0 0 22px;padding:16px 18px;border-left:2px solid #f5cf72;background:#0e0c0a;font-size:16px;line-height:1.6;color:#f4ecda;">
        ${safeMessage}
      </blockquote>
      <p style="margin:0;font-family:monospace;font-size:10px;letter-spacing:0.14em;color:#8c7d60;">
        SENT ${timestamp}
      </p>
    </div>
  `.trim();

  const text = [
    "ENTROPY — New Visitor Reflection",
    `Rating: ${data.rating}/5 (${stars})`,
    `From: ${data.name}`,
    `Favourite Chapter: ${data.favoriteChapter}`,
    "",
    data.message,
    "",
    `Sent: ${timestamp}`,
  ].join("\n");

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `ENTROPY Reflection (${data.rating}/5) — ${data.name}`,
        html,
        text,
      }),
    });
    const resendJson = (await resendRes.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
    };
    if (!resendRes.ok) {
      return json({ sent: false, error: resendJson.message || "Resend rejected the email request." }, 502);
    }
    return json({ sent: true, id: resendJson.id ?? null });
  } catch {
    return json({ sent: false, error: "Could not reach Resend email service. Try again." }, 502);
  }
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/reflection") {
      return handleReflection(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

export default worker;
