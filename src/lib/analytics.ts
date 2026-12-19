import posthog from "posthog-js";

type Events = {
  resources_searched: { query: string; results: number };
  location_used: Record<string, never>;
  resource_details_opened: { name: string };
  survey_submitted: Record<string, never>;
  view_changed: { view: string };
};

export function track<T extends keyof Events>(event: T, props: Events[T]) {
  if (!posthog.__loaded) {
    return;
  }
  posthog.capture(event, props);
}
