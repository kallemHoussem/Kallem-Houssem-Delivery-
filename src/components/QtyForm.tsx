import { setCartItem } from "@/lib/customer-actions";

export default function QtyForm({
  productId,
  quantity,
  className,
  disabled,
  children,
}: {
  productId: string;
  quantity: number;
  className?: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <form action={setCartItem}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="quantity" value={quantity} />
      <button disabled={disabled} className={className}>
        {children}
      </button>
    </form>
  );
}
