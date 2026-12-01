"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Uploads a private document to `driver-documents/{userId}/...` and stores only the path. */
export default function DriverDocUpload({
  userId,
  name,
  kind,
  label,
  doneLabel,
  busyLabel,
  errorLabel,
}: {
  userId: string;
  name: string;
  kind: string;
  label: string;
  doneLabel: string;
  busyLabel: string;
  errorLabel: string;
}) {
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setFailed(true);
      return;
    }
    setBusy(true);
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const target = `${userId}/${kind}-${crypto.randomUUID()}.${ext}`;
    const { error } = await createClient().storage.from("driver-documents").upload(target, file, { contentType: file.type });
    if (error) {
      setFailed(true);
    } else {
      setFailed(false);
      setPath(target);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-1">
      <span className="block text-sm font-medium">{label}</span>
      <input type="hidden" name={name} value={path} />
      <input
        type="file"
        accept="image/jpeg,image/png,application/pdf"
        onChange={onFile}
        className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-stone-900 file:px-4 file:py-2 file:text-white"
      />
      {busy && <p className="text-xs text-stone-500">{busyLabel}</p>}
      {path && <p className="text-xs text-green-700">✓ {doneLabel}</p>}
      {failed && <p className="text-xs text-red-700">{errorLabel}</p>}
    </div>
  );
}
