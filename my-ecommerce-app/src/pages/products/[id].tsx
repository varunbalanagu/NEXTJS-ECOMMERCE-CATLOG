import { GetServerSideProps } from "next";
import Link from "next/link";

import AddToCartButton from "@/components/AddToCartButton";
import AuthButtons from "@/components/AuthButtons";
import prisma from "@/lib/prisma";

type ProductDetailProps = {
  product: {
    id: string;
    name: string;
    description: string;
    price: number;
    imageUrl: string;
  };
};

export const getServerSideProps: GetServerSideProps<ProductDetailProps> = async (context) => {
  const id = context.params?.id;

  if (typeof id !== "string") {
    return { notFound: true };
  }

  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      imageUrl: true,
    },
  });

  if (!product) {
    return { notFound: true };
  }

  return {
    props: {
      product,
    },
  };
};

export default function ProductDetailPage({ product }: ProductDetailProps) {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <Link className="text-sm underline" href="/">
          Back to catalog
        </Link>
        <AuthButtons />
      </header>

      <article className="grid gap-6 rounded-lg border bg-white p-6 md:grid-cols-2">
        <img src={product.imageUrl} alt={product.name} className="h-80 w-full rounded-md object-cover" />

        <div>
          <h1 className="mb-3 text-3xl font-bold" data-testid="product-name">
            {product.name}
          </h1>
          <p className="mb-4 text-lg font-semibold" data-testid="product-price">
            ${product.price.toFixed(2)}
          </p>
          <p className="mb-6 text-gray-700" data-testid="product-description">
            {product.description}
          </p>
          <AddToCartButton productId={product.id} testId="add-to-cart-button" />
        </div>
      </article>
    </main>
  );
}
