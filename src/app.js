import {
  applyContrastBrightness, eccentricLens, grayscale, invert, sharpen, zoomRect,
} from "./filters.js";
import { PROFILES, sanitizeProfile } from "./profiles.js";

const $ = (id) => document.getElementById(id);
const screen = $("screen");
const ctx = screen.getContext("2d", { willReadFrequently: true });
const video = document.createElement("video");
video.playsInline = true;
video.muted = true;
const snap = document.createElement("canvas"); // copie de l'image avant la loupe
snap.width = screen.width;
snap.height = screen.height;
const snapCtx = snap.getContext("2d");

const STORAGE_KEY = "visionplus.profile";
const CONTROLS = ["zoom", "contrast", "brightness", "sharpen"];
const FLAGS = ["invert", "grayscale", "lens"];
const state = { running: false, frozen: false };

function setStatus(text) { $("status").textContent = text; }

function speak(text) {
  if (!$("speak").checked || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang: "fr-CA" }));
}

function readSettings() {
  const s = {};
  for (const id of CONTROLS) s[id] = Number($(id).value);
  for (const id of FLAGS) s[id] = $(id).checked;
  return sanitizeProfile(s);
}

function writeSettings(p) {
  for (const id of CONTROLS) { $(id).value = p[id]; $(id + "Out").textContent = String(p[id]); }
  for (const id of FLAGS) $(id).checked = p[id];
}

function loadSavedProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeProfile(JSON.parse(raw)) : null;
  } catch { return null; } // stockage indisponible ou contenu corrompu : on ignore
}

function renderFrame() {
  const { width: W, height: H } = screen;
  const p = readSettings();
  const z = zoomRect(video.videoWidth || W, video.videoHeight || H, p.zoom);
  ctx.drawImage(video, z.x, z.y, z.w, z.h, 0, 0, W, H);

  if (p.lens) snapCtx.drawImage(screen, 0, 0);

  const frame = ctx.getImageData(0, 0, W, H);
  applyContrastBrightness(frame.data, p.contrast, p.brightness);
  if (p.grayscale) grayscale(frame.data);
  if (p.invert) invert(frame.data);
  sharpen(frame.data, W, H, p.sharpen);
  ctx.putImageData(frame, 0, 0);

  if (p.lens) {
    const { src, dst, scotoma } = eccentricLens(W, H);
    ctx.drawImage(snap, src.x, src.y, src.w, src.h, dst.x, dst.y, dst.w, dst.h);
    ctx.strokeStyle = "#ffd400";
    ctx.lineWidth = 3;
    ctx.strokeRect(dst.x, dst.y, dst.w, dst.h);
    ctx.beginPath();
    ctx.arc(scotoma.cx, scotoma.cy, scotoma.r, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

function loop() {
  if (!state.running) return;
  if (!state.frozen && video.readyState >= 2) renderFrame();
  requestAnimationFrame(loop);
}

async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus("Caméra non disponible : ouvrez la page via localhost ou HTTPS.");
    return;
  }
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false,
    });
    await video.play();
    state.running = true;
    $("start").textContent = "Arrêter la caméra";
    setStatus("Caméra active.");
    loop();
  } catch (err) {
    setStatus(err.name === "NotAllowedError" ? "Accès à la caméra refusé." : "Impossible de démarrer la caméra.");
  }
}

function stopCamera() {
  state.running = false;
  video.srcObject?.getTracks().forEach((t) => t.stop());
  video.srcObject = null;
  $("start").textContent = "Démarrer la caméra";
  setStatus("Caméra arrêtée.");
}

function applyProfile(key) {
  const p = key === "custom" ? loadSavedProfile() : PROFILES[key];
  if (!p) return;
  writeSettings(p);
  $("profile").value = key;
  speak(p.label);
}

function toggleFreeze() {
  state.frozen = !state.frozen;
  $("freeze").setAttribute("aria-pressed", String(state.frozen));
  setStatus(state.frozen ? "Image figée." : state.running ? "Caméra active." : "Caméra arrêtée.");
}

function init() {
  const select = $("profile");
  const keys = Object.keys(PROFILES);
  for (const key of keys) select.add(new Option(PROFILES[key].label, key));
  if (loadSavedProfile()) select.add(new Option("Mon profil", "custom"));

  select.addEventListener("change", () => applyProfile(select.value));
  for (const id of [...CONTROLS, ...FLAGS]) {
    $(id).addEventListener("input", () => {
      if (CONTROLS.includes(id)) $(id + "Out").textContent = $(id).value;
    });
  }
  $("start").addEventListener("click", () => (state.running ? stopCamera() : startCamera()));
  $("freeze").addEventListener("click", toggleFreeze);
  $("save").addEventListener("click", () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readSettings(), label: "Mon profil" }));
      if (![...select.options].some((o) => o.value === "custom")) select.add(new Option("Mon profil", "custom"));
      select.value = "custom";
      setStatus("Profil enregistré sur cet appareil.");
    } catch { setStatus("Enregistrement impossible : stockage local indisponible."); }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type === "range") return;
    if (e.code === "Space" && e.target === document.body) { e.preventDefault(); toggleFreeze(); }
    const n = Number(e.key);
    if (n >= 1 && n <= keys.length) applyProfile(keys[n - 1]);
    if (e.key === "+" || e.key === "=") { $("zoom").stepUp(); $("zoomOut").textContent = $("zoom").value; }
    if (e.key === "-") { $("zoom").stepDown(); $("zoomOut").textContent = $("zoom").value; }
  });

  applyProfile("standard");
}

init();
