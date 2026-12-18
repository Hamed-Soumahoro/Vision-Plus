// Fonctions de traitement d'image pures (sans DOM) : testables avec Node et utilisables dans le navigateur.
// `data` est un tableau RGBA (Uint8ClampedArray) modifié sur place.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const clamp255 = (v) => clamp(Math.round(v), 0, 255);

export function applyContrastBrightness(data, contrast = 1, brightness = 0) {
  const c = clamp(contrast, 0.5, 3);
  const b = clamp(brightness, -100, 100);
  for (let i = 0; i < data.length; i += 4) {
    for (let k = 0; k < 3; k++) data[i + k] = clamp255((data[i + k] - 128) * c + 128 + b);
  }
  return data;
}

export function invert(data) {
  for (let i = 0; i < data.length; i += 4) {
    for (let k = 0; k < 3; k++) data[i + k] = 255 - data[i + k];
  }
  return data;
}

export function grayscale(data) {
  for (let i = 0; i < data.length; i += 4) {
    const y = clamp255(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    data[i] = data[i + 1] = data[i + 2] = y;
  }
  return data;
}

// Accentuation des contours (masque laplacien), force entre 0 et 1.
export function sharpen(data, width, height, strength = 0) {
  const s = clamp(strength, 0, 1);
  if (s === 0 || width < 3 || height < 3) return data;
  const src = Uint8ClampedArray.from(data);
  const row = width * 4;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      for (let k = 0; k < 3; k++) {
        const i = y * row + x * 4 + k;
        const lap = 4 * src[i] - src[i - 4] - src[i + 4] - src[i - row] - src[i + row];
        data[i] = clamp255(src[i] + s * 2 * lap);
      }
    }
  }
  return data;
}

// Rectangle source d'un zoom numérique centré en (cx, cy) exprimés en fraction de l'image (0 à 1).
export function zoomRect(width, height, zoom, cx = 0.5, cy = 0.5) {
  const z = clamp(zoom, 1, 6);
  const w = width / z;
  const h = height / z;
  return {
    x: clamp(cx * width - w / 2, 0, width - w),
    y: clamp(cy * height - h / 2, 0, height - h),
    w,
    h,
  };
}

// « Loupe excentrée » (expérimentale) : la zone centrale (celle qu'un scotome central peut masquer)
// est agrandie et affichée à côté, dans une zone périphérique de l'image.
export function eccentricLens(width, height, { scotomaRadius = 0.12, lensScale = 1.8, angleDeg = 0 } = {}) {
  const r = clamp(scotomaRadius, 0.03, 0.3) * Math.min(width, height);
  const size = 2 * r * clamp(lensScale, 1, 3);
  const angle = (angleDeg * Math.PI) / 180;
  const dist = r + size / 2 + 4;
  const cx = width / 2 + Math.cos(angle) * dist;
  const cy = height / 2 + Math.sin(angle) * dist;
  return {
    scotoma: { cx: width / 2, cy: height / 2, r },
    src: { x: width / 2 - r, y: height / 2 - r, w: 2 * r, h: 2 * r },
    dst: {
      x: clamp(cx - size / 2, 0, width - size),
      y: clamp(cy - size / 2, 0, height - size),
      w: size,
      h: size,
    },
  };
}

export function rectOverlapsCircle(rect, circle) {
  const nx = clamp(circle.cx, rect.x, rect.x + rect.w);
  const ny = clamp(circle.cy, rect.y, rect.y + rect.h);
  return (nx - circle.cx) ** 2 + (ny - circle.cy) ** 2 < circle.r ** 2;
}
