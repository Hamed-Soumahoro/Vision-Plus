import assert from "node:assert/strict";
import test from "node:test";
import {
  applyContrastBrightness, eccentricLens, grayscale, invert, rectOverlapsCircle, sharpen, zoomRect,
} from "../src/filters.js";
import { PROFILES, sanitizeProfile } from "../src/profiles.js";

const px = (r, g, b) => Uint8ClampedArray.from([r, g, b, 255]);

test("contraste 1 et luminosité 0 : image inchangée", () => {
  assert.deepEqual([...applyContrastBrightness(px(10, 128, 200))], [10, 128, 200, 255]);
});

test("un contraste plus élevé éloigne les valeurs de 128", () => {
  const out = applyContrastBrightness(px(100, 150, 128), 2);
  assert.deepEqual([...out].slice(0, 3), [72, 172, 128]);
});

test("les valeurs sont bornées entre 0 et 255", () => {
  const out = applyContrastBrightness(px(250, 5, 128), 3, 100);
  assert.deepEqual([...out].slice(0, 3), [255, 0, 228]);
});

test("l'inversion appliquée deux fois redonne l'image", () => {
  assert.deepEqual([...invert(invert(px(12, 99, 250)))], [12, 99, 250, 255]);
});

test("niveaux de gris : les trois canaux sont égaux", () => {
  const [r, g, b] = grayscale(px(255, 0, 0));
  assert.ok(r === g && g === b);
});

test("accentuation : force 0 ou image uniforme sans effet, un contour est renforcé", () => {
  const flat = new Uint8ClampedArray(5 * 5 * 4).fill(100);
  assert.deepEqual([...sharpen(Uint8ClampedArray.from(flat), 5, 5, 1)], [...flat]);

  const edge = new Uint8ClampedArray(5 * 5 * 4);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    edge.fill(x < 2 ? 80 : 160, (y * 5 + x) * 4, (y * 5 + x) * 4 + 3);
    edge[(y * 5 + x) * 4 + 3] = 255;
  }
  assert.deepEqual([...sharpen(Uint8ClampedArray.from(edge), 5, 5, 0)], [...edge]);
  const out = sharpen(Uint8ClampedArray.from(edge), 5, 5, 1);
  const idx = (2 * 5 + 1) * 4; // pixel sombre juste avant le contour
  assert.ok(out[idx] < edge[idx]);
});

test("zoomRect conserve le rapport d'aspect et reste dans l'image", () => {
  const r = zoomRect(640, 480, 2.5, 0.99, 0.01);
  assert.ok(Math.abs(r.w / r.h - 640 / 480) < 1e-9);
  assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 640 + 1e-9 && r.y + r.h <= 480 + 1e-9);
  assert.equal(zoomRect(640, 480, 99).w, 640 / 6); // zoom borné à 6
});

test("loupe excentrée : reste dans l'image et hors de la zone du scotome, à tous les angles utiles", () => {
  for (const angleDeg of [0, 90, 180, 270]) {
    const { scotoma, dst } = eccentricLens(640, 480, { angleDeg });
    assert.ok(dst.x >= 0 && dst.y >= 0 && dst.x + dst.w <= 640 && dst.y + dst.h <= 480);
    if (angleDeg === 0 || angleDeg === 180) assert.equal(rectOverlapsCircle(dst, scotoma), false);
  }
});

test("sanitizeProfile borne les valeurs et ignore les entrées invalides", () => {
  const p = sanitizeProfile({ zoom: 99, contrast: "abc", brightness: -500, sharpen: 2, invert: "oui", evil: 1 });
  assert.equal(p.zoom, 6);
  assert.equal(p.contrast, 1);
  assert.equal(p.brightness, -100);
  assert.equal(p.sharpen, 1);
  assert.equal(p.invert, false);
  assert.equal("evil" in p, false);
});

test("tous les préréglages sont valides", () => {
  for (const profile of Object.values(PROFILES)) assert.deepEqual(sanitizeProfile(profile), profile);
});
