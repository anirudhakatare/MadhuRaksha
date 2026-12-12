// Finds the numbers MadhuRaksha needs inside text read from a lab report.
// It only suggests values. The user always confirms or corrects them.

export type Found = { value: number; label: string };
export type GlucoseKind = "postprandial" | "random" | "fasting" | "unknown";
export type Extracted = {
  age?: Found; bmi?: Found; height?: Found; weight?: Found;
  glucose?: Found & { kind: GlucoseKind };
  warnings: string[];
};

const norm = (t: string) => t.replace(/[\u00A0\t]+/g, " ").replace(/ {2,}/g, " ");

// Text that follows a label, limited to the same line and the next one.
function afterLabel(text: string, re: RegExp): { rest: string; shown: string } | null {
  const m = re.exec(text);
  if (!m) return null;
  const start = m.index + m[0].length;
  const lines = text.slice(start, start + 160).split("\n");
  const rest = (lines[0] + " " + (lines[0].match(/\d/) ? "" : lines[1] ?? "")).slice(0, 110);
  return { rest, shown: (m[0] + " " + rest).replace(/\s+/g, " ").trim().slice(0, 70) };
}

// 'Post Prandial (2 hrs) 142 mg/dL' must read 142, not the 2.
const dropHours = (s: string) => s.replace(/\b\d{1,2}\s*-?\s*h(?:ou)?rs?\b\.?/gi, " ");

function glucoseFrom(text: string, labelRe: RegExp): Found | null {
  const hit = afterLabel(text, labelRe);
  if (!hit) return null;
  const nums = dropHours(hit.rest).matchAll(/(\d{1,3}(?:\.\d+)?)\s*(mg\s*\/\s*d\s*l|mmol\s*\/\s*l)?/gi);
  for (const n of nums) {
    let v = parseFloat(n[1]);
    const unit = (n[2] ?? "").toLowerCase().replace(/\s/g, "");
    if (unit.startsWith("mmol")) v = Math.round(v * 18);          // mmol/L to mg/dL
    else if (!unit && !(v >= 40 && v <= 500)) continue;            // no unit: accept plausible numbers only
    if (v >= 40 && v <= 500) return { value: Math.round(v), label: hit.shown };
  }
  return null;
}

export function extractValues(raw: string): Extracted {
  const text = norm(raw);
  const out: Extracted = { warnings: [] };

  const kinds: [GlucoseKind, RegExp][] = [
    ["postprandial", /(post[\s-]*prandial|p\.?\s?p\.?\s?b\.?\s?s|p\.?\s?p\.?\s?g\b|\bogtt|2\s*-?\s*h(?:ou)?rs?\.?\s*(?:post|plasma|glucose|after))[^0-9\n]{0,40}?/i],
    ["random", /(random|\br\.?\s?b\.?\s?s\b)[^0-9\n]{0,40}?/i],
    ["fasting", /(fasting|\bf\.?\s?b\.?\s?s\b|\bf\.?\s?p\.?\s?g\b)[^0-9\n]{0,40}?/i],
    ["unknown", /(glucose|blood\s+sugar)[^0-9\n]{0,40}?/i],
  ];
  for (const [kind, re] of kinds) {
    const g = glucoseFrom(text, re);
    if (g) { out.glucose = { ...g, kind }; break; }
  }
  if (out.glucose && out.glucose.kind !== "postprandial")
    out.warnings.push(
      out.glucose.kind === "fasting"
        ? "The glucose found looks like a fasting value. The model was trained on 2-hour values, so it can under-estimate risk."
        : "Please check the glucose value. The model expects a blood sugar taken about 2 hours after a glucose drink or meal."
    );

  const age =
    /\bage\b[^0-9\n]{0,12}(\d{1,3})/i.exec(text) ||
    /(\d{1,3})\s*(?:y|yrs?|years?)\s*\/\s*[mf]/i.exec(text) ||
    /(\d{1,3})\s*(?:years?|yrs?)\b/i.exec(text);
  if (age && +age[1] >= 1 && +age[1] <= 110) out.age = { value: +age[1], label: age[0].trim() };

  const bmi = /\bbmi\b[^0-9\n]{0,15}(\d{2}(?:\.\d+)?)/i.exec(text);
  if (bmi && +bmi[1] >= 10 && +bmi[1] <= 70) out.bmi = { value: +bmi[1], label: bmi[0].trim() };

  const h = /height[^0-9\n]{0,12}(\d{1,3}(?:\.\d+)?)\s*(cm|m)?\b/i.exec(text);
  if (h) {
    let v = parseFloat(h[1]);
    if (v < 3) v *= 100;                                           // metres to cm
    if (v >= 100 && v <= 230) out.height = { value: Math.round(v), label: h[0].trim() };
  }
  const w = /weight[^0-9\n]{0,12}(\d{2,3}(?:\.\d+)?)\s*(?:kg|kgs)?/i.exec(text);
  if (w && +w[1] >= 25 && +w[1] <= 250) out.weight = { value: +w[1], label: w[0].trim() };

  if (!out.bmi && out.height && out.weight) {
    const b = Math.round((out.weight.value / Math.pow(out.height.value / 100, 2)) * 10) / 10;
    out.bmi = { value: b, label: `calculated from height ${out.height.value} cm and weight ${out.weight.value} kg` };
  }
  return out;
}
