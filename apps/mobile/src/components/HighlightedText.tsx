import { Text } from "react-native";
import { highlightSegments, type HighlightFinding } from "../lib/highlight";
import { type, useFindingStyle, useTheme } from "../theme";

export function HighlightedText({ text, findings }: { text: string; findings: HighlightFinding[] }) {
  const p = useTheme();
  const fs = useFindingStyle();
  const segs = highlightSegments(text, findings);
  return (
    <Text style={[type.callout, { lineHeight: 26, color: p.label }]}>
      {segs.map((s, i) => (
        <Text
          key={i}
          style={s.status ? { backgroundColor: fs[s.status].tint, color: fs[s.status].color, fontWeight: "700", borderRadius: 6 } : undefined}
        >
          {s.text}
        </Text>
      ))}
    </Text>
  );
}
