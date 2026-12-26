/** The journey supplies a continuous --read value from 0 to 1. A word
 * reaches full contrast just as the next one begins to take on colour. */
export function ScrollFillText({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <p className={className}>
      {words.map((word, i) => (
        <span
          key={i}
          data-unit
          style={{
            color: `color-mix(in srgb, white calc(clamp(0, var(--read, 1) * ${words.length} - ${i}, 1) * 100%), #aebeb5)`,
          }}
        >
          {word}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
