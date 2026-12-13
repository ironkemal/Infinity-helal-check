export interface HighlightFinding {
  matchedText: string;
  span?: [number, number];
  status: "haram" | "supheli" | "bilgi" | "temiz";
}

export interface Segment {
  text: string;
  /** Vurgulanan bölümde en kötü bulgu durumu. */
  status?: HighlightFinding["status"];
}

const RANK: Record<HighlightFinding["status"], number> = { temiz: 0, bilgi: 1, supheli: 2, haram: 3 };

interface Range {
  start: number;
  end: number;
  status: HighlightFinding["status"];
}

function locate(text: string, f: HighlightFinding): Range | null {
  if (f.span) {
    const [s, e] = f.span;
    if (Number.isInteger(s) && Number.isInteger(e) && s >= 0 && e > s && e <= text.length) {
      return { start: s, end: e, status: f.status };
    }
  }
  const needle = f.matchedText.trim();
  if (!needle) return null;
  const idx = text.toLowerCase().indexOf(needle.toLowerCase());
  if (idx < 0) return null;
  return { start: idx, end: idx + needle.length, status: f.status };
}

/**
 * Bulguların eşleştiği bölümleri işaretleyerek metni parçalara ayırır.
 * Konum yoksa matchedText ile aranır; örtüşenler birleştirilir (en kötü durum kazanır).
 * "temiz" (kalkan) bulgular vurgulanmaz.
 */
export function highlightSegments(text: string, findings: HighlightFinding[]): Segment[] {
  if (!text) return [];
  const ranges = findings
    .filter((f) => f.status !== "temiz")
    .map((f) => locate(text, f))
    .filter((r): r is Range => r !== null)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const merged: Range[] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r.start < last.end) {
      last.end = Math.max(last.end, r.end);
      if (RANK[r.status] > RANK[last.status]) last.status = r.status;
    } else {
      merged.push({ ...r });
    }
  }

  const out: Segment[] = [];
  let pos = 0;
  for (const r of merged) {
    if (r.start > pos) out.push({ text: text.slice(pos, r.start) });
    out.push({ text: text.slice(r.start, r.end), status: r.status });
    pos = r.end;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}
