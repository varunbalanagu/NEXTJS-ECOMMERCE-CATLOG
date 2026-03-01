import { useSession } from "next-auth/react";

type AddToCartButtonProps = {
  productId: string;
  testId: string;
};

export default function AddToCartButton({ productId, testId }: AddToCartButtonProps) {
  const { status } = useSession();

  const handleAddToCart = async () => {
    if (status !== "authenticated") {
      window.location.href = "/api/auth/signin";
      return;
    }

    const response = await fetch("/api/cart", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        productId,
        quantity: 1,
      }),
    });

    if (!response.ok) {
      alert("Unable to add product to cart.");
      return;
    }

    alert("Product added to cart.");
  };

  return (
    <button
      data-testid={testId}
      className="rounded-md bg-black px-3 py-2 text-sm font-medium text-white"
      onClick={handleAddToCart}
      type="button"
    >
      Add to Cart
    </button>
  );
}
