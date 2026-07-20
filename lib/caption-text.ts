export function captionTextToPlainText(value: string) {
  return value
    .replace(/^WEBVTT[^\n]*\n+/i, "")
    .replace(/\r/g, "")
    .split("\n")
    .filter((line) => line.trim() && !/^\d+$/.test(line.trim()) && !/^\d{2}:\d{2}(?::\d{2})?[.,]\d{3}\s+-->/.test(line.trim()))
    .map((line) => line.replace(/<[^>]+>/g, "").trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
