export interface TrialRecord { raw: string; status: 'live' | 'die'; reason: string }

function creationTime(value: unknown, depth = 0): number | null {
  if (depth > 8 || value == null) return null;
  if (typeof value === 'string') {
    try { return creationTime(JSON.parse(value), depth + 1); } catch { return null; }
  }
  if (typeof value !== 'object') return null;
  for (const [key, nested] of Object.entries(value)) {
    if (key.toLowerCase() === 'creationtimems' && (typeof nested === 'number' || typeof nested === 'string')) {
      const n = Number(nested);
      if (Number.isFinite(n) && n > 0) return n < 100000000000 ? n * 1000 : n;
    }
  }
  for (const nested of Object.values(value)) {
    const found = creationTime(nested, depth + 1);
    if (found !== null) return found;
  }
  return null;
}

export function classifyTrial(raw: string, now = Date.now()): TrialRecord {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { raw, status: 'die', reason: 'JSON không hợp lệ' }; }
  const time = creationTime(parsed);
  if (time === null) return { raw, status: 'die', reason: 'Thiếu creationTimeMs' };
  const age = now - time;
  if (age < -5 * 60 * 1000) return { raw, status: 'die', reason: 'Thời gian tạo nằm trong tương lai' };
  return { raw, status: age <= 50 * 60 * 1000 ? 'live' : 'die', reason: age <= 50 * 60 * 1000 ? 'Chưa quá 50 phút' : 'Đã quá 50 phút' };
}

export function splitTrialRecords(source: string): string[] {
  const text = source.replace(/^\uFEFF/, '').trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.map(item => typeof item === 'string' ? item : JSON.stringify(item)) : [text];
  } catch { /* Support adjacent JSON objects and line-separated records. */ }
  const records: string[] = [];
  let start = -1, depth = 0, quoted = false, escaped = false, gap = 0;
  const pushLines = (value: string) => records.push(...value.split(/\r?\n/).map(line => line.trim()).filter(line => line && !/^[,\[\]]+$/.test(line)));
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (start < 0) { if (c === '{') { pushLines(text.slice(gap, i)); start = i; depth = 1; quoted = false; escaped = false; } continue; }
    if (quoted) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quoted = false; continue; }
    if (c === '"') quoted = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) { records.push(text.slice(start, i + 1)); start = -1; gap = i + 1; }
  }
  pushLines(text.slice(start >= 0 ? start : gap));
  return records;
}