"use client";

import { useState } from "react";
import { saveClientAction } from "../app/actions.js";
import { parseClient } from "../lib/validate.js";

export function ClientForm({ client }) {
  const [error, setError] = useState("");
  return (
    <form
      className="card form"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const parsed = parseClient({
          name: formData.get("name"),
          email: formData.get("email"),
          company: formData.get("company"),
          notes: formData.get("notes"),
        });
        if (parsed.error) {
          setError(parsed.error);
          return;
        }
        const result = await saveClientAction(formData);
        if (result?.error) setError(result.error);
      }}
    >
      {client ? <input type="hidden" name="id" value={client.id} /> : null}
      <label>
        Ad
        <input name="name" defaultValue={client?.name || ""} />
      </label>
      <label>
        E-posta
        <input name="email" type="email" defaultValue={client?.email || ""} />
      </label>
      <label>
        Şirket
        <input name="company" defaultValue={client?.company || ""} />
      </label>
      <label>
        Notlar
        <textarea name="notes" defaultValue={client?.notes || ""} />
      </label>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit">
        {client ? "Müşteriyi kaydet" : "Müşteri ekle"}
      </button>
    </form>
  );
}
