"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Metni kopyala" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn secondary"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? "Kopyalandı" : label}
    </button>
  );
}
