import "katex/dist/katex.min.css";
import katex from "katex";

interface MathRendererProps {
  content: string;
  block?: boolean;
}

interface Segment {
  text: string;
  isMath: boolean;
  isBlock: boolean;
}

function parseMathSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  let remaining = content;

  while (remaining.length > 0) {
    // Check for block math $$...$$
    const blockStart = remaining.indexOf("$$");
    // Check for inline math $...$
    const inlineStart = remaining.indexOf("$");

    if (blockStart === 0) {
      const blockEnd = remaining.indexOf("$$", 2);
      if (blockEnd > 0) {
        segments.push({
          text: remaining.substring(2, blockEnd),
          isMath: true,
          isBlock: true,
        });
        remaining = remaining.substring(blockEnd + 2);
        continue;
      }
    }

    if (inlineStart === 0 && blockStart !== 0) {
      const inlineEnd = remaining.indexOf("$", 1);
      if (inlineEnd > 0) {
        segments.push({
          text: remaining.substring(1, inlineEnd),
          isMath: true,
          isBlock: false,
        });
        remaining = remaining.substring(inlineEnd + 1);
        continue;
      }
    }

    // Find the next math delimiter
    const nextMath = remaining.indexOf("$");
    if (nextMath > 0) {
      segments.push({
        text: remaining.substring(0, nextMath),
        isMath: false,
        isBlock: false,
      });
      remaining = remaining.substring(nextMath);
    } else {
      segments.push({
        text: remaining,
        isMath: false,
        isBlock: false,
      });
      break;
    }
  }

  return segments;
}

export function MathRenderer({ content, block = false }: MathRendererProps) {
  const segments = parseMathSegments(content);

  return (
    <span className="math-content">
      {segments.map((seg, i) => {
        if (seg.isMath) {
          const html = katex.renderToString(seg.text, {
            throwOnError: false,
            displayMode: block || seg.isBlock,
          });
          return (
            <span
              key={i}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return <span key={i}>{seg.text}</span>;
      })}
    </span>
  );
}
