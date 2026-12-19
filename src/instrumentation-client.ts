import posthog, { type CaptureResult } from "posthog-js";

const privatePaths = ["/admin", "/login", "/invite"];

function cleanUrl(value: unknown) {
  if (typeof value !== "string" || !value) {
    return value;
  }
  try {
    const url = new URL(value);
    url.searchParams.delete("lat");
    url.searchParams.delete("lng");
    return url.toString();
  } catch {
    return value;
  }
}

function beforeSend(event: CaptureResult | null) {
  if (!event) {
    return null;
  }
  const path = event.properties.$pathname;
  if (typeof path === "string" && privatePaths.some((p) => path.startsWith(p))) {
    return null;
  }
  event.properties.$current_url = cleanUrl(event.properties.$current_url);
  event.properties.$referrer = cleanUrl(event.properties.$referrer);
  return event;
}

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (key) {
  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    defaults: "2025-05-24",
    autocapture: false,
    disable_session_recording: true,
    person_profiles: "identified_only",
    before_send: beforeSend,
  });
}
