"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { saveProduct, type FormState } from "@/lib/merchant-actions";
import ImageUpload from "./ImageUpload";

type Product = {
  id: string;
  category_id: string | null;
  name_fr: string;
  name_ar: string;
  description_fr: string | null;
  description_ar: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  track_stock: boolean;
  stock_qty: number;
  requires_prescription: boolean;
};

const input =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

export default function ProductForm({
  locale,
  storeId,
  storeType,
  categories,
  product,
}: {
  locale: string;
  storeId: string;
  storeType: string;
  categories: { id: string; label: string }[];
  product?: Product;
}) {
  const t = useTranslations("Merchant");
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, undefined);
  const [track, setTrack] = useState(product?.track_stock ?? false);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="storeId" value={storeId} />
      {product && <input type="hidden" name="productId" value={product.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {t("nameFr")}
          <input name="nameFr" required minLength={2} defaultValue={product?.name_fr} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("nameAr")}
          <input name="nameAr" required minLength={2} dir="rtl" defaultValue={product?.name_ar} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("descFr")}
          <textarea name="descFr" rows={2} defaultValue={product?.description_fr ?? ""} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("descAr")}
          <textarea name="descAr" rows={2} dir="rtl" defaultValue={product?.description_ar ?? ""} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("price")}
          <input name="price" required inputMode="decimal" dir="ltr" defaultValue={product?.price} placeholder="0.000" className={`${input} mt-1 text-start`} />
        </label>
        <label className="block text-sm font-medium">
          {t("category")}
          <select name="categoryId" defaultValue={product?.category_id ?? ""} className={`${input} mt-1`}>
            <option value="">{t("noCategory")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ImageUpload
        bucket="product-images"
        storeId={storeId}
        name="imageUrl"
        initialUrl={product?.image_url}
        label={t("image")}
        busyLabel={t("uploading")}
        errorLabel={t("uploadError")}
      />

      <div className="space-y-3 rounded-xl bg-stone-50 p-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="available" defaultChecked={product?.is_available ?? true} />
          {t("available")}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="trackStock" checked={track} onChange={(e) => setTrack(e.target.checked)} />
          {t("trackStock")}
        </label>
        {track && !product && (
          <label className="block font-medium">
            {t("stockQty")}
            <input name="stockQty" type="number" min={0} defaultValue={0} dir="ltr" className={`${input} mt-1 text-start`} />
          </label>
        )}
        {track && product && <p className="text-xs text-stone-500">{t("stockHint", { n: product.stock_qty })}</p>}
        {storeType === "pharmacy" && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="requiresPrescription" defaultChecked={product?.requires_prescription ?? false} />
            {t("requiresPrescription")}
          </label>
        )}
      </div>

      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`errors.${state.error}`)}
        </p>
      )}
      <button disabled={pending} className="w-full rounded-xl bg-orange-600 px-4 py-3 font-bold text-white disabled:opacity-60">
        {t("save")}
      </button>
    </form>
  );
}
