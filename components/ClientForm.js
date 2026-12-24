"use client";

import { useState } from "react";
import { saveClientAction } from "../app/actions.js";

export function ClientForm({ client }) {
  const [error, setError] = useState("");
  return (
    <form
      className="card form"
      action={async (formData) => {
        const result = await saveClientAction(formData);
        if (result?.error) setError(result.error);
      }}
    >
      {client ? <input type="hidden" name="id" value={client.id} /> : null}
      <label>
        Ad
        <input name="name" defaultValue={client?.name || ""} required />
      </label>
      <label>
        E-posta
        <input name="email" type="email" defaultValue={client?.email || ""} required />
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
