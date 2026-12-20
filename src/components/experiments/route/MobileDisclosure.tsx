import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import type { ReactNode } from "react";

/** Keep the desktop roadbook continuous; put secondary phone actions one tap away. */
export function MobileDisclosure({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={"ff-mobile-disclosure " + className} data-expanded={open}>
      <button
        className="ff-mobile-reveal"
        type="button"
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      <div className="ff-mobile-disclosure-body" id={id}>
        {children}
      </div>
    </div>
  );
}
