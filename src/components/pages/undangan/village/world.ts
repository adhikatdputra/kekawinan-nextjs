// In desa.webp pixels, x/y are walkable entrances. Hosts are anchored at their feet.
export const couple = { x: 628, y: 346 };
export const board = { x: 898, y: 346 };
export const mailbox = { x: 768, y: 526 };
export const desk = { x: 988, y: 804 };

export const places = [
  { id: "undangan", label: "Undangan", x: mailbox.x, y: mailbox.y + 42, sign: [mailbox.x, mailbox.y - 164] },
  { id: "acara", label: "Acara", x: board.x, y: board.y + 106, sign: [board.x, board.y - 203] },
  { id: "mempelai", label: "Mempelai", x: couple.x, y: couple.y + 106, sign: [couple.x, couple.y - 203] },
  { id: "cerita", label: "Cerita Kami", x: 1150, y: 345, sign: [1210, 142] },
  { id: "foto", label: "Galeri Foto", x: 292, y: 511, sign: [164, 367] },
  { id: "ucapan", label: "Ucapan", x: 1230, y: 511, sign: [1372, 367] },
  { id: "hadiah", label: "Kado & Rekening", x: 440, y: 731, sign: [302, 605] },
  { id: "rsvp", label: "RSVP", x: desk.x - 84, y: desk.y - 16, sign: [desk.x, desk.y - 206] },
] as const;

export type Place = Omit<typeof places[number], "label"> & { label: string };
export type Direction = "up" | "left" | "right" | "down";
export type Point = { x: number; y: number };
export const start = { x: mailbox.x, y: mailbox.y + 122 };

export const keys = new Map<string, Direction>([
  ["arrowup", "up"], ["w", "up"], ["arrowdown", "down"], ["s", "down"],
  ["arrowleft", "left"], ["a", "left"], ["arrowright", "right"], ["d", "right"],
]);

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

export function move(p: Point, direction: Direction, distance: number) {
  const dx = Number(direction === "right") - Number(direction === "left");
  const dy = Number(direction === "down") - Number(direction === "up");
  // Follow the curved perimeter around the houses and stay above the river.
  const y = clamp(p.y + dy * distance, 312, 823);
  const edge = Math.max(286, 302 + (435 - y) * .57, 286 + (y - 562) * .77);
  // Leave space for the desk along the southeast path and the couple by the joglo.
  const right = Math.max(desk.x - 84, 1250 - (y - 524) * 2.1);
  const x = clamp(p.x + dx * distance, edge, Math.min(1536 - edge, right));
  const front = (prop: Point) => prop.y + 106 - Math.max(0, Math.abs(x - prop.x) - 46) * 2;
  return { x, y: Math.max(y, front(couple), front(board)) };
}

export function nearest(p: Point, targets: readonly Place[]) {
  const distance = (spot: Place) => Math.hypot(spot.x - p.x, spot.y - p.y);
  return targets.reduce((best, spot) => distance(spot) < distance(best) ? spot : best);
}

export function camera(p: Point, width: number, height: number) {
  const zoom = Math.max(.66, width / 1250, height / 940);
  const offset = clamp((768 - p.x) * .23, -width * .2, width * .2);
  // Frame the stage below the toolbar and leave room for the controls on arrival.
  const stageTop = couple.y - 203;
  const focus = Math.max(height / 2, Math.min(height - 164, (start.y - stageTop) * zoom + 68));
  return {
    zoom,
    x: clamp(width / 2 + offset - p.x * zoom, width - 1536 * zoom, 0),
    y: clamp(focus - p.y * zoom, height - 1024 * zoom, 0),
  };
}
