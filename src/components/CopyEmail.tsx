"use client";

import { useEffect, useState } from "react";
import styles from "./CopyEmail.module.css";

const FEEDBACK_MS = 2400;

type Props = { email: string; label: string; copied: string; failed: string; onCopied?: () => void };

export function CopyEmail({ email, label, copied, failed, onCopied }: Props) {
  const [outcome, setOutcome] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (outcome === "idle") return;
    const timer = setTimeout(() => setOutcome("idle"), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [outcome]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setOutcome("copied");
      onCopied?.();
    } catch {
      setOutcome("failed");
    }
  }

  const labels = { idle: label, copied, failed };
  return (
    <>
      <button type="button" className="button" onClick={copy} aria-label={label}>
        <span className={styles.labels} aria-hidden="true">
          {(["idle", "copied", "failed"] as const).map((state) => (
            <span key={state} data-shown={state === outcome}>
              {labels[state]}
            </span>
          ))}
        </span>
      </button>
      <span className="srOnly" role="status">
        {outcome === "idle" ? "" : labels[outcome]}
      </span>
    </>
  );
}
