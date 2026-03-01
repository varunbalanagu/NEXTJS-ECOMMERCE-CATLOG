import Link from "next/link";

import AddToCartButton from "@/components/AddToCartButton";

type ProductCardProps = {
  product: {
    id: string;
    name: string;
    description: string;
    price: number;
    imageUrl: string;
  };
};

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <article
      data-testid={`product-card-${product.id}`}
      className="rounded-lg border bg-white p-4 shadow-sm"
    >
      <img
        src={product.imageUrl}
        alt={product.name}
        className="mb-3 h-40 w-full rounded-md object-cover"
      />
      <h2 className="text-lg font-semibold">{product.name}</h2>
      <p className="mt-1 text-sm text-gray-600 line-clamp-2">{product.description}</p>
      <p className="mt-3 text-base font-bold">${product.price.toFixed(2)}</p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <Link className="text-sm underline" href={`/products/${product.id}`}>
          View Details
        </Link>
        <AddToCartButton testId={`add-to-cart-button-${product.id}`} productId={product.id} />
      </div>
    </article>
  );
}
