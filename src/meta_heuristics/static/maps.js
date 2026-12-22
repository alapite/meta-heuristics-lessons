import {algorithms} from "./charts.js";

const limits = {
  seed: [0, 4294967295, 17], budget: [40, 2000, 240], temperature: [.1, 500, 80],
  cooling: [.5, .999, .98], population: [2, 40, 12], mutation: [0, 1, .25],
};
function fields(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some(key => !allowed.includes(key))) throw Error("Unexpected file fields.");
}

export function validatePoints(points, draft = false) {
  if (!Array.isArray(points) || (!draft && points.length < 4) || points.length > 16)
    throw Error("Use 4–16 stops including the depot.");
  for (const p of points) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(n => Number.isFinite(n) && n >= 5 && n <= 95))
      throw Error("Each coordinate must be a number from 5 to 95.");
  }
  if (new Set(points.map(String)).size !== points.length) throw Error("Use a distinct location for every stop.");
}

export function validateFile(file) {
  fields(file, ["version", "map", "settings", "initial_route"]);
  if (file.version !== 1) throw Error("Expected a version 1 map.");
  fields(file.map, ["name", "points"]);
  const {name, points} = file.map;
  if (typeof name !== "string" || !name.trim() || name.length > 60) throw Error("Use a map name of 1–60 characters.");
  validatePoints(points);
  const route = file.initial_route;
  if (route !== undefined && (!Array.isArray(route) || route.length !== points.length || route[0] !== 0 ||
      new Set(route).size !== points.length || !route.every(i => Number.isInteger(i) && i >= 0 && i < points.length)))
    throw Error("Start at 0 and visit each stop once.");
  fields(file.settings, ["algorithm", ...Object.keys(limits)]);
  const settings = {...file.settings};
  if (typeof settings.algorithm !== "string" || !Object.hasOwn(algorithms, settings.algorithm))
    throw Error("Select one of the four searches.");
  for (const [key, [min, max, fallback]] of Object.entries(limits)) {
    if (!Object.hasOwn(settings, key)) settings[key] = fallback;
    const value = settings[key];
    if (!Number.isFinite(value) || value < min || value > max ||
        (["seed", "budget", "population"].includes(key) && !Number.isInteger(value)))
      throw Error(`Check ${key}: expected ${min}–${max}.`);
  }
  return {version: 1, map: {name: name.trim(), points: structuredClone(points)}, settings,
    ...(route ? {initial_route: route.slice()} : {})};
}

export async function readMap(file) {
  if (file.size > 65536) throw Error("Choose a JSON file no larger than 64 KiB.");
  const text = await file.text();
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw Error("Invalid JSON. Choose an exported map file."); }
  return validateFile(parsed);
}

export function template(name, seed, count) {
  const square = [[20, 20], [80, 20], [80, 80], [20, 80]];
  let points, route;
  if (name === "Local trap") points = JSON.parse(document.querySelector("#trap-points").textContent);
  if (name === "Square" || name === "Crossing") {
    points = square;
    route = name === "Square" ? [0, 1, 2, 3] : [0, 2, 1, 3];
  }
  if (name === "Outlier") points = [[15, 20], [32, 15], [41, 31], [18, 42], [32, 37], [90, 90]];
  if (name === "Two clusters") points = [[15, 22], [26, 15], [31, 30], [18, 35], [65, 75], [77, 64], [88, 70], [74, 86]];
  if (name === "Circle") points = Array.from({length: 10}, (_, i) =>
    [Math.cos, Math.sin].map(fn => Math.round(50 + 40 * fn(i * Math.PI / 5))));
  if (name === "Random") {
    const random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return 5 + Math.floor(seed / 2 ** 32 * 91);
    };
    points = [];
    while (points.length < count) {
      const p = [random(), random()];
      if (!points.some(([x, y]) => x === p[0] && y === p[1])) points.push(p);
    }
  }
  return {name, points, route: route ?? points.map((_, i) => i), fixed: Boolean(route)};
}
