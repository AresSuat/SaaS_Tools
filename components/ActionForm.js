"use client";

import { useState } from "react";
import { parseDate } from "../lib/validate.js";

export function ActionForm({ action, children, className = "actions", requireDate }) {
  const [error, setError] = useState("");
  return (
    <form
      className={className}
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        if (requireDate && !parseDate(formData.get(requireDate))) {
          setError("Geçerli bir vade tarihi seçin.");
          return;
        }
        const result = await action(formData);
        if (result?.error) setError(result.error);
      }}
    >
      {children}
      {error ? <p className="error">{error}</p> : null}
    </form>
  );
}
