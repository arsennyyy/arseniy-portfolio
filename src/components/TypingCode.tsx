import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const syntax = /("[^"]*"|\b(?:import|from|export|const|var|CREATE|TABLE|PRIMARY KEY|NOT NULL|SELECT|FROM)\b)/;

function describeCode(lines: readonly string[]) {
  let nextLine = 0;
  return lines.map((line) => {
    const start = nextLine;
    nextLine += line.length + 1;
    let nextPart = 0;
    const tokens = line.split(syntax).map((text, index) => {
      const offset = nextPart;
      nextPart += text.length;
      const style = text.startsWith('"') ? 'syntax-value' : index % 2 ? 'syntax-key' : undefined;
      return { text, offset, style };
    });
    return { start, length: line.length, tokens };
  });
}

export function TypingCode({ lines, label, play }: { lines: readonly string[]; label: string; play: boolean }) {
  const reducedMotion = useReducedMotion();
  const code = useMemo(() => lines.join('\n'), [lines]);
  const rows = useMemo(() => describeCode(lines), [lines]);
  const [characters, setCharacters] = useState(0);

  useEffect(() => {
    if (reducedMotion || !play) return;
    let position = 0;
    let timer: ReturnType<typeof setTimeout>;
    function type() {
      const character = code[position++];
      setCharacters(position);
      if (position < code.length) {
        const delay = character === '\n' ? 100 : /[,;{]/.test(character) ? 58 : 19;
        timer = setTimeout(type, delay);
      }
    }
    timer = setTimeout(type, 260);
    return () => clearTimeout(timer);
  }, [code, play, reducedMotion]);

  const printed = reducedMotion ? code.length : characters;
  const completed = printed >= code.length;
  return <div className="editor-lines" role="img" aria-label={`Пример кода ${label}`}>
    {rows.map(({ start, length, tokens }, index) => {
      const active = play && !completed && printed >= start && printed <= start + length;
      const visible = Math.max(0, Math.min(length, printed - start));
      return <div className={active ? 'editor-line is-typing' : 'editor-line'} key={index} aria-hidden="true">
        <span className="editor-number">{index + 1}</span>
        <code>
          {tokens.map(({ text, offset, style }, part) => {
            const count = Math.max(0, Math.min(text.length, visible - offset));
            const cursor = active && visible === offset + count && (count > 0 || part === 0);
            return <b key={part} className={style}>
              <span className={cursor ? 'typing-cursor' : undefined}>{text.slice(0, count)}</span>
              <span className="typing-remaining">{text.slice(count)}</span>
            </b>;
          })}
        </code>
      </div>;
    })}
  </div>;
}
