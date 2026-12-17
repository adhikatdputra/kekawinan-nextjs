import assert from "node:assert/strict";
import { board, camera, couple, desk, keys, move, nearest, places, start } from "../src/components/pages/undangan/village/world";

for (const [index, key] of ["w", "s", "a", "d"].entries()) {
  assert.equal(keys.get(key), keys.get(["arrowup", "arrowdown", "arrowleft", "arrowright"][index]));
}

for (const spot of places) {
  let p = start;
  p = move(p, spot.y < p.y ? "up" : "down", Math.abs(spot.y - p.y));
  p = move(p, spot.x < p.x ? "left" : "right", Math.abs(spot.x - p.x));
  assert.equal(nearest(p, places), spot);
  assert.ok(Math.hypot(p.x - spot.x, p.y - spot.y) < 20);
  for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1440, 900]]) {
    const { zoom, x, y } = camera(p, w, h);
    assert.ok(x <= 0 && y <= 0 && 1536 * zoom + x >= w && 1024 * zoom + y >= h);
    assert.ok(p.x * zoom + x > 0 && p.x * zoom + x < w);
    assert.ok(p.y * zoom + y > 96 && p.y * zoom + y < h - 135);
  }
}
assert.equal(move({ x: 768, y: 500 }, "down", 2000).y, 823);
assert.equal(move({ x: 768, y: 500 }, "left", 2000).x, 286);
const byCouple = move({ x: couple.x, y: 480 }, "up", 250);
assert.equal(byCouple.y, couple.y + 106);
assert.equal(nearest(byCouple, places).id, "mempelai");
const byBoard = move({ x: board.x, y: 480 }, "up", 250);
assert.equal(byBoard.y, board.y + 106);
assert.equal(nearest(byBoard, places).id, "acara");
assert.equal(nearest(start, places).id, "undangan");
const byDesk = move({ x: start.x, y: desk.y }, "right", 500);
assert.equal(byDesk.x, desk.x - 84);
assert.equal(nearest(byDesk, places).id, "rsvp");
for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
  const phone = camera(start, w, h);
  assert.ok((couple.y - 203) * phone.zoom + phone.y >= 60);
  assert.ok(start.y * phone.zoom + phone.y <= h - 160);
}
console.log("Village movement, camera and eight entrances OK");
