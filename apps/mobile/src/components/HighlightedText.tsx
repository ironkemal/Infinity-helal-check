import { Text } from "react-native";
import { highlightSegments, type HighlightFinding } from "../lib/highlight";
import { colors, highlightBg } from "../theme";

export function HighlightedText({ text, findings }: { text: string; findings: HighlightFinding[] }) {
  const segs = highlightSegments(text, findings);
  return (
    <Text style={{ fontSize: 15, lineHeight: 22, color: colors.text }}>
      {segs.map((s, i) => (
        <Text
          key={i}
          style={s.status ? { backgroundColor: highlightBg[s.status], fontWeight: "700" } : undefined}
        >
          {s.text}
        </Text>
      ))}
    </Text>
  );
}
