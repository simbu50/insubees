import "server-only";

/**
 * Firebase Cloud Messaging sender (server side).
 *
 * Uses the FCM HTTP v1 API via a service account. We avoid pulling the full
 * firebase-admin SDK on the edge by minting an OAuth token from the service
 * account and POSTing to the v1 endpoint.
 */

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

function getServiceAccount(): ServiceAccount {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!b64) throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 not set");
  return JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
}

async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const { createSign } = await import("crypto");
  const signature = createSign("RSA-SHA256")
    .update(`${header}.${claim}`)
    .sign(sa.private_key, "base64url");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claim}.${signature}`,
    }),
  });
  const json = await res.json();
  if (!json.access_token) throw new Error("FCM token exchange failed");
  return json.access_token as string;
}

function base64url(s: string): string {
  return Buffer.from(s).toString("base64url");
}

export async function sendPush(
  tokens: string[],
  message: { title: string; body: string; data?: Record<string, string> },
): Promise<{ sent: number; failed: number }> {
  if (tokens.length === 0) return { sent: 0, failed: 0 };
  const sa = getServiceAccount();
  const accessToken = await getAccessToken(sa);
  const endpoint = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;

  let sent = 0;
  let failed = 0;
  // v1 has no multicast; fan out (batch in production with a queue).
  await Promise.all(
    tokens.map(async (token) => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: message.title, body: message.body },
            data: message.data ?? {},
          },
        }),
      });
      if (res.ok) sent++;
      else failed++;
    }),
  );
  return { sent, failed };
}
