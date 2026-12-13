// Splits report text into short passages (about 500 characters) so search can point to the right spot.
export const MAX_CHUNKS = 200;

export function chunkText(raw: string, target = 500): string[] {
  const lines = raw.replace(/\r/g, "").split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const chunks: string[] = [];
  let cur: string[] = [], len = 0;

  const flush = () => {
    if (cur.length) chunks.push(cur.join("\n"));
    const last = cur[cur.length - 1];
    cur = last ? [last] : [];            // carry the last line over, so a value is never cut off from its label
    len = last ? last.length : 0;
  };

  for (let line of lines) {
    while (line.length > target * 2) {   // very long line: cut at a space
      const cut = line.lastIndexOf(" ", target) > 0 ? line.lastIndexOf(" ", target) : target;
      cur.push(line.slice(0, cut)); len += cut; flush();
      line = line.slice(cut).trim();
    }
    cur.push(line); len += line.length + 1;
    if (len >= target) flush();
  }
  if (cur.length && (chunks.length === 0 || cur.join("\n") !== chunks[chunks.length - 1].split("\n").slice(-cur.length).join("\n"))) chunks.push(cur.join("\n"));
  return chunks.slice(0, MAX_CHUNKS);
}
