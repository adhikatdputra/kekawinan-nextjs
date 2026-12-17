import type { InvitationText } from "@/lib/invitation-text";

export default function InvitationQuote({ text }: { text: InvitationText }) {
  if (!text.quote) return null;
  return (
    <>
      <span className="whitespace-pre-line">&ldquo;{text.quote}&rdquo;</span>
      {text.quoteSource && (
        <>
          <br />
          {text.quoteSource}
        </>
      )}
    </>
  );
}
