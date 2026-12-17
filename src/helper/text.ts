/** Text to safe HTML with <br> line breaks. Guests write some of this text, so their markup is escaped. */
export function nl2br(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
}
