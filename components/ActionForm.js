"use client";

import { useState } from "react";

export function ActionForm({ action, children, className = "actions" }) {
  const [error, setError] = useState("");
  return (
    <form
      className={className}
      action={async (formData) => {
        const result = await action(formData);
        if (result?.error) setError(result.error);
      }}
    >
      {children}
      {error ? <p className="error">{error}</p> : null}
    </form>
  );
}
