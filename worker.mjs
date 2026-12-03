// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// Enforcing by default is not safe yet: the sites' ad and analytics tags load
// scripts the allowlist cannot foresee, and a blocked script is a broken tool
// or lost revenue that nothing on the page reports.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable.
const cspManifestCache = new WeakMap();

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

// ==========================================================================
// The site's own API (backend-contract.md, .shipsite/plan/owner-accounts.md):
//   POST /api/_site/contact        the contact form; stored in D1
//                                  shipsite_contact_messages
//   POST /api/_site/events         shipsite_analytics_visit_view beacons;
//                                  stored in D1 shipsite_events
//   GET  /api/auth/google          Google sign-in (OAuth 2.0 + OIDC)
//   GET  /api/auth/google/callback
//   GET  /api/auth/me              signed-in state from SHIPSITE_SESSION
//   POST /api/auth/sign-out        clears SHIPSITE_SESSION
// The payment routes are absent on purpose: this site's release contract has
// requiresBilling false and publicSalesAllowed false (it sells nothing), so
// there is no checkout, plan or webhook route to call.
// ==========================================================================

const MAX_BODY_BYTES = 32 * 1024;
const EVENT_NAME = /^[a-z0-9][a-z0-9_ .-]{0,63}$/i;
// Purchase, refund and subscription events arrive from the payment webhook
// on the owner's server path, never from a browser: a browser that claims
// one is lying about money and is refused outright (owner-accounts.md).
const PAYMENT_NAME = /(purchase|refund|revenue|payment|charge|subscription|checkout|paid)/i;
// The only values an analytics event may carry; anything else is stripped.
const PAYLOAD_KEYS = ["count", "plan", "tier", "format", "amount_usd", "provider", "value", "name"];

function apiJson(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
      "Cache-Control": "no-store",
      ...extra,
    },
  });
}

function randomHex(bytes) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

function base64url(bytes) {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlDecode(text) {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacSign(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return base64url(new Uint8Array(signature));
}

async function hmacMatches(secret, data, signature) {
  const expected = await hmacSign(secret, data);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

async function readJsonBody(request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return { error: "payload_too_large" };
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return { error: "invalid_json" };
  }
}

// Bounded, in-memory rate limit per visitor (the load balancer already drops
// floods before they reach the Worker; this is the polite cap). A QA visit
// is capped by the x-shipsite-qa-visit header the probe carries; anyone else
// by their connecting IP.
const contactAttempts = new Map();
const CONTACT_LIMIT_PER_HOUR = 6;

function contactRateOk(key) {
  const now = Date.now();
  const hourAgo = now - 3600_000;
  const times = (contactAttempts.get(key) ?? []).filter((t) => t > hourAgo);
  times.push(now);
  contactAttempts.set(key, times);
  if (contactAttempts.size > 5000) {
    for (const [mapKey, value] of contactAttempts) {
      if (!value.some((t) => t > hourAgo)) contactAttempts.delete(mapKey);
    }
  }
  return times.length <= CONTACT_LIMIT_PER_HOUR;
}

async function handleContact(request, env) {
  if (request.method !== "POST") return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  const body = await readJsonBody(request);
  if (body.error) return apiJson({ ok: false, error: body.error }, 400);
  const name = String(body.name ?? "").trim().slice(0, 200);
  const email = String(body.email ?? "").trim().slice(0, 320);
  const message = String(body.message ?? "").trim().slice(0, 4000);
  const path = String(body.path ?? "").trim().slice(0, 300);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!message || !validEmail) {
    return apiJson({ ok: false, error: "invalid", detail: "A message and a valid reply email are required." }, 400);
  }
  const visit = request.headers.get("x-shipsite-qa-visit");
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const rateKey = visit ? `visit:${visit}` : `ip:${ip}`;
  if (!contactRateOk(rateKey)) {
    return apiJson({ ok: false, error: "rate_limited", detail: "Too many messages from this connection in one hour. Please try again later." }, 429);
  }
  if (!env.DB) {
    return apiJson({ ok: false, error: "storage_unavailable", detail: "The message could not be stored right now." }, 503);
  }
  const payload = JSON.stringify({
    name,
    email,
    message,
    ua: String(request.headers.get("user-agent") ?? "").slice(0, 300),
  });
  const id = `msg_${randomHex(16)}`;
  const createdAt = new Date().toISOString();
  await env.DB
    .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?1, ?2, ?3, ?4)")
    .bind(id, path, payload, createdAt)
    .run();
  return apiJson({ ok: true, status: "stored", id }, 201);
}

async function handleEvents(request, env) {
  if (request.method !== "POST") return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  const body = await readJsonBody(request);
  if (body.error) return apiJson({ ok: false, error: body.error }, 400);
  const list = Array.isArray(body) ? body : Array.isArray(body.events) ? body.events : [body];
  if (list.length === 0 || list.length > 20) return apiJson({ ok: false, error: "invalid_event" }, 400);
  const rows = [];
  for (const entry of list) {
    const name = String(entry?.type ?? entry?.name ?? entry?.event ?? "").trim();
    if (!EVENT_NAME.test(name)) return apiJson({ ok: false, error: "invalid_event" }, 400);
    if (PAYMENT_NAME.test(name)) return apiJson({ ok: false, error: "payment_events_refused" }, 400);
    const source = entry?.payload ?? entry?.props ?? {};
    const payload = { type: name };
    for (const key of PAYLOAD_KEYS) {
      const value = source?.[key];
      if (value === undefined || value === null) continue;
      payload[key] = typeof value === "number" ? value : String(value).slice(0, 1000);
    }
    rows.push({
      id: `evs_${randomHex(16)}`,
      path: String(entry?.path ?? "").slice(0, 300),
      payload: JSON.stringify(payload),
      createdAt: new Date().toISOString(),
    });
  }
  if (!env.DB) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  for (const row of rows) {
    await env.DB
      .prepare("INSERT INTO shipsite_events (id, path, payload, created_at) VALUES (?1, ?2, ?3, ?4)")
      .bind(row.id, row.path, row.payload, row.createdAt)
      .run();
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

function sessionSecret(env) {
  return env.SESSION_SECRET || env.GOOGLE_CLIENT_SECRET || null;
}

function sessionCookieName() {
  return "SHIPSITE_SESSION";
}

function readCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return null;
}

async function sessionFromRequest(request, env) {
  const secret = sessionSecret(env);
  const raw = readCookie(request, sessionCookieName());
  if (!secret || !raw) return null;
  const [sub, exp, signature] = raw.split(".");
  if (!sub || !exp || !signature) return null;
  const expAt = Number(exp);
  if (!Number.isFinite(expAt) || expAt * 1000 < Date.now()) return null;
  if (!(await hmacMatches(secret, `${sub}.${exp}`, signature))) return null;
  return { sub, exp: expAt };
}

async function handleAuthMe(request, env) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return apiJson({ ok: false, error: "api_key_missing", signedIn: false }, 503);
  const session = await sessionFromRequest(request, env);
  if (!session) return apiJson({ ok: false, signedIn: false });
  return apiJson({ ok: true, signedIn: true, user: { sub: session.sub } });
}

async function handleSignOut(request, env) {
  if (request.method !== "POST") return apiJson({ ok: false, error: "method_not_allowed" }, 405);
  return apiJson({ ok: true, signedIn: false }, 200, {
    "Set-Cookie": `${sessionCookieName()}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
  });
}

async function handleAuthStart(request, env, url) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return apiJson({ ok: false, error: "api_key_missing" }, 503);
  const next = url.searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const nonce = randomHex(16);
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = base64url(new TextEncoder().encode(JSON.stringify({ next: safeNext, nonce, iat: issuedAt })));
  const signature = await hmacSign(clientSecret, payload);
  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", "openid email profile");
  authorize.searchParams.set("state", `${payload}.${signature}`);
  authorize.searchParams.set("nonce", nonce);
  authorize.searchParams.set("prompt", "select_account");
  return Response.redirect(authorize.toString(), 302);
}

async function handleAuthCallback(request, env, url) {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return apiJson({ ok: false, error: "api_key_missing" }, 503);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") ?? "";
  const [payload, signature] = state.split(".");
  if (!code || !payload || !signature) return apiJson({ ok: false, error: "invalid_state" }, 400);
  if (!(await hmacMatches(clientSecret, payload, signature))) return apiJson({ ok: false, error: "invalid_state" }, 400);
  let stateData;
  try {
    stateData = JSON.parse(new TextDecoder().decode(base64urlDecode(payload)));
  } catch {
    return apiJson({ ok: false, error: "invalid_state" }, 400);
  }
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return apiJson({ ok: false, error: "token_exchange_failed" }, 502);
  const tokens = await tokenResponse.json();
  const infoResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!infoResponse.ok) return apiJson({ ok: false, error: "userinfo_failed" }, 502);
  const info = await infoResponse.json();
  const sub = String(info.sub ?? "").slice(0, 128);
  if (!sub) return apiJson({ ok: false, error: "userinfo_failed" }, 502);
  const exp = Math.floor(Date.now() / 1000) + 30 * 24 * 3600;
  const signatureOut = await hmacSign(clientSecret, `${sub}.${exp}`);
  const next = typeof stateData?.next === "string" && stateData.next.startsWith("/") && !stateData.next.startsWith("//") ? stateData.next : "/";
  return new Response(null, {
    status: 302,
    headers: {
      Location: next,
      "Set-Cookie": `${sessionCookieName()}=${sub}.${exp}.${signatureOut}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 24 * 3600}`,
    },
  });
}

async function handleApi(request, env, url) {
  const path = url.pathname;
  if (path === "/api/_site/contact") return handleContact(request, env);
  if (path === "/api/_site/events") return handleEvents(request, env);
  if (path === "/api/auth/me") return handleAuthMe(request, env);
  if (path === "/api/auth/sign-out") return handleSignOut(request, env);
  if (path === "/api/auth/google") return handleAuthStart(request, env, url);
  if (path === "/api/auth/google/callback") return handleAuthCallback(request, env, url);
  return apiJson({ ok: false, error: "not_found" }, 404);
}

export default {
  async fetch(request, env) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" } });
    const requestUrl = new URL(request.url);
    if (requestUrl.pathname === "/api" || requestUrl.pathname.startsWith("/api/")) {
      return handleApi(request, env, requestUrl);
    }
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(requestUrl.pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12). A body
    // without a declared type is served as plain text, so the block message
    // names an honest type and the 404 stays diagnosable as a 404.
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) headers.set("X-Frame-Options", "DENY");
    else headers.delete("X-Frame-Options");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = response.status === 404 ? "/404" : cspRouteKey(requestUrl.pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`)].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    const status = permanentRedirectStatus(response.status);
    return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
  },
};
