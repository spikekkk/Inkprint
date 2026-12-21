export function extractFutureTaskDates(text: string): string[] {
  const dates = new Set<string>();
  for (const match of text.matchAll(/@(\d{4}-\d{2}-\d{2})\b/g)) {
    const date = match[1];
    const parsed = new Date(`${date}T12:00:00`);
    if (!Number.isNaN(parsed.getTime()) && isoDate(parsed) === date) dates.add(date);
  }
  return [...dates];
}

function isoDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
