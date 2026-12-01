"use client";

import { useEffect, useState } from "react";

/** A button that asks a second time in place, so the page keeps its own look. */
export default function ConfirmButton({
  className = "",
  disabled = false,
  question,
  onConfirm,
  children,
}: {
  className?: string;
  disabled?: boolean;
  question: string;
  onConfirm: () => void;
  children: React.ReactNode;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 6000);
    return () => clearTimeout(timer);
  }, [armed]);

  useEffect(() => {
    if (disabled) setArmed(false);
  }, [disabled]);

  return (
    <button
      type="button"
      className={armed ? `${className} armed`.trim() : className}
      disabled={disabled}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          return;
        }
        setArmed(false);
        onConfirm();
      }}
    >
      {armed ? question : children}
    </button>
  );
}
