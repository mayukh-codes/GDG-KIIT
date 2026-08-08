export function extractEvidenceFromText(text: string): string[] {
  return text
    .split(/\n|\r\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 8);
}
