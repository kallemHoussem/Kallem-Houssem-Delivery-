"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ImageUpload({
  bucket,
  storeId,
  name,
  initialUrl,
  label,
  busyLabel,
  errorLabel,
}: {
  bucket: "store-media" | "product-images";
  storeId: string;
  name: string;
  initialUrl?: string | null;
  label: string;
  busyLabel: string;
  errorLabel: string;
}) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFailed(true);
      return;
    }
    setBusy(true);
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${storeId}/${crypto.randomUUID()}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type });
    if (error) {
      setFailed(true);
    } else {
      setFailed(false);
      setUrl(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium">{label}</span>
      <input type="hidden" name={name} value={url} />
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-24 rounded-xl border border-stone-200 object-cover" />
      )}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onFile}
        className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-stone-900 file:px-4 file:py-2 file:text-white"
      />
      {busy && <p className="text-xs text-stone-500">{busyLabel}</p>}
      {failed && <p className="text-xs text-red-700">{errorLabel}</p>}
    </div>
  );
}
