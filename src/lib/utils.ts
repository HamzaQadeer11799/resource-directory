export { cn } from "cn";

// so % and _ in a search are matched literally in LIKE
export function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
