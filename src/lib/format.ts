export const kes = (n: number) =>
  "KES " + Math.round(Number(n) || 0).toLocaleString("en-KE");

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const monthKey = (iso: string) => (iso || "").slice(0, 7);

export const currentMonthKey = () => todayISO().slice(0, 7);

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function monthsElapsed(moveInDate: string, until = todayISO()) {
  const start = new Date(`${moveInDate}T00:00:00`);
  const end = new Date(`${until}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diff =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - start.getUTCMonth()) +
    1;
  return Math.max(1, diff);
}

export const initials = (name: string) =>
  (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

export function normalizePhone(v: string) {
  return (v || "").replace(/[^\d+]/g, "").trim();
}

/** Compare phone numbers tolerating +254 / 0 prefixes. */
export function phoneKey(v: string) {
  const digits = normalizePhone(v).replace(/\D/g, "");
  return digits.slice(-9);
}
