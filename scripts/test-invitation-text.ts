// Self-check for src/lib/invitation-text.ts: pnpm test:invitation-text
import assert from "node:assert/strict";
import { INVITATION_STYLES, parseInvitationText, presetText, showEvent, type InvitationStyle } from "../src/lib/invitation-text";
import { DEFAULT_WHATSAPP_MESSAGE, WHATSAPP_MESSAGE_MAX_LENGTH, defaultWhatsappMessage } from "../src/lib/whatsapp-message";

// Invitations without a chosen style keep the original behaviour
assert.equal(defaultWhatsappMessage(null), DEFAULT_WHATSAPP_MESSAGE);
assert.equal(defaultWhatsappMessage(undefined), DEFAULT_WHATSAPP_MESSAGE);
assert.equal(showEvent(null, null, null), true);

for (const style of Object.keys(INVITATION_STYLES) as InvitationStyle[]) {
  const text = presetText(style);
  assert.deepEqual(parseInvitationText(text), text, `preset ${style} must be storable as is`);
  assert.ok(defaultWhatsappMessage(text).length <= WHATSAPP_MESSAGE_MAX_LENGTH);
  if (style !== "ISLAM") assert.doesNotMatch(JSON.stringify(text) + defaultWhatsappMessage(text), /Allah SWT|Assalam|Bismillah|Q\.S|Akad/);
}

const kristen = presetText("KRISTEN");
assert.equal(showEvent(kristen, "", null), false);
assert.equal(showEvent(kristen, "", "Gereja"), true);
assert.deepEqual(parseInvitationText({ ...kristen, quote: ' "Kasih itu sabar" ', ceremony: " ", extra: 1 }), {
  ...kristen,
  quote: "Kasih itu sabar",
});
assert.deepEqual(parseInvitationText({ style: "UMUM", quoteSource: "Anonim" }), {
  style: "UMUM", greeting: "", opening: "", quote: "", quoteSource: "", ceremony: "Upacara Pernikahan",
});
for (const bad of [undefined, "ISLAM", [], {}, { style: "toString" }, { ...kristen, quote: 1 }, { ...kristen, ceremony: "x".repeat(61) }]) {
  assert.equal(typeof parseInvitationText(bad), "string");
}

console.log("invitation-text: ok");
