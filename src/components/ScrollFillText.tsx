import { Fragment } from "react";

/** A moving band of ink spans three words. Each word is anchored in its
 * own line box, so the paragraph doesn't reflow while it fills. */
export function ScrollFillText({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <p className={className}>
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span
            data-unit
            style={{
              ["--lit" as string]: `clamp(0, (var(--read, 1) * ${words.length + 2} - ${i}) / 3, 1)`,
            }}
          >
            {word}
          </span>
        </Fragment>
      ))}
    </p>
  );
}
