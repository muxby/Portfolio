import { Fragment, type CSSProperties } from "react";

export function ScrollFillText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  const total = Array.from(text.replace(/ /g, "")).length;
  let offset = 0;
  return (
    <p className={className} aria-label={text}>
      {words.map((word, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className="reveal-word" aria-hidden="true">
            {Array.from(word).map((letter, j) => (
              <span
                key={j}
                data-unit
                style={
                  {
                    "--lit": `clamp(0, var(--read, 1) * ${total + 3} - ${offset++}, 1)`,
                  } as CSSProperties
                }
              >
                {letter}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </p>
  );
}
