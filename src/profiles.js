import { clamp } from "./filters.js";

// Préréglages de départ : points de départ ajustables, PAS des recommandations médicales.
export const PROFILES = {
  standard: { label: "Standard", zoom: 1, contrast: 1, brightness: 0, sharpen: 0, invert: false, grayscale: false, lens: false },
  lecture: { label: "Lecture", zoom: 2.5, contrast: 1.8, brightness: 10, sharpen: 0.6, invert: true, grayscale: true, lens: false },
  deplacement: { label: "Environnement", zoom: 1.2, contrast: 1.4, brightness: 0, sharpen: 0.8, invert: false, grayscale: false, lens: false },
  faibleLuminosite: { label: "Faible luminosité", zoom: 1.5, contrast: 1.3, brightness: 50, sharpen: 0.4, invert: false, grayscale: false, lens: false },
  loupeExcentree: { label: "Loupe excentrée (expérimental)", zoom: 1, contrast: 1.3, brightness: 0, sharpen: 0.3, invert: false, grayscale: false, lens: true },
};

const num = (v, lo, hi, fallback) => (Number.isFinite(Number(v)) ? clamp(Number(v), lo, hi) : fallback);

// Valide et borne un profil (ex. lu depuis le stockage local) : valeurs inconnues ignorées.
export function sanitizeProfile(p = {}) {
  const d = PROFILES.standard;
  return {
    label: typeof p.label === "string" ? p.label.slice(0, 40) : d.label,
    zoom: num(p.zoom, 1, 6, d.zoom),
    contrast: num(p.contrast, 0.5, 3, d.contrast),
    brightness: num(p.brightness, -100, 100, d.brightness),
    sharpen: num(p.sharpen, 0, 1, d.sharpen),
    invert: p.invert === true,
    grayscale: p.grayscale === true,
    lens: p.lens === true,
  };
}
