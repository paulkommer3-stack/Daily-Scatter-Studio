interface PagesContext {
  request: Request;
  params: {
    action?: string;
  };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function encodeBasicAuth(username: string, appPassword: string): string {
  const bytes = new TextEncoder().encode(`${username}:${appPassword}`);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return "Basic " + btoa(binary);
}

function validatePublicHttpUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const parsed = new URL(withScheme);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Site URL must start with https:// or http://");
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    throw new Error("Private or local WordPress URLs are not permitted.");
  }
  return parsed;
}

function formatWpError(
  status: number,
  data: Record<string, unknown>
): string {
  if (data.code === "rest_not_logged_in") {
    return "WordPress did not receive your Basic Auth credentials (rest_not_logged_in). Check that .htaccess forwards HTTP_AUTHORIZATION and wp-config.php maps it to PHP_AUTH_USER.";
  }
  return String(data.message || `HTTP ${status}`);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const action = context.params.action || "";
    const body = (await context.request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    const siteUrl = typeof body.siteUrl === "string" ? body.siteUrl : "";
    const username = typeof body.username === "string" ? body.username : "";
    const appPassword =
      typeof body.appPassword === "string" ? body.appPassword : "";

    if (!siteUrl || !username || !appPassword) {
      return jsonResponse(
        {
          error:
            "Site URL, Username, and Application Password are required.",
        },
        400
      );
    }

    const parsed = validatePublicHttpUrl(siteUrl);
    const base = parsed.origin + parsed.pathname.replace(/\/+$/, "");
    const authHeader = encodeBasicAuth(username, appPassword);

    if (action === "test") {
      const wpRes = await fetch(`${base}/wp-json/wp/v2/users/me`, {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
      });
      const data = (await wpRes.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!wpRes.ok) {
        return jsonResponse(
          { error: formatWpError(wpRes.status, data) },
          wpRes.status
        );
      }
      return jsonResponse({ name: data.name || username, id: data.id });
    }

    if (action === "publish") {
      const postPayload: Record<string, string> = {
        title: String(body.title || "Untitled Post"),
        content: String(body.content || ""),
        status: body.status === "publish" ? "publish" : "draft",
      };
      if (typeof body.slug === "string" && body.slug) {
        postPayload.slug = body.slug;
      }
      if (typeof body.excerpt === "string" && body.excerpt) {
        postPayload.excerpt = body.excerpt;
      }

      const wpRes = await fetch(`${base}/wp-json/wp/v2/posts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify(postPayload),
      });
      const data = (await wpRes.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      if (!wpRes.ok) {
        return jsonResponse(
          { error: formatWpError(wpRes.status, data) },
          wpRes.status
        );
      }
      return jsonResponse({
        id: data.id,
        status: data.status,
        link: data.link,
        editUrl: `${base}/wp-admin/post.php?post=${data.id}&action=edit`,
      });
    }

    return jsonResponse({ error: `Unknown WordPress route: ${action}` }, 404);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "WordPress request failed.";
    return jsonResponse({ error: message }, 500);
  }
}
