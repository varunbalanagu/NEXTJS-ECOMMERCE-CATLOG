import useSWR from "swr";
import Link from "next/link";
import { GetServerSideProps } from "next";
import { getServerSession } from "next-auth/next";

import AuthButtons from "@/components/AuthButtons";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

type CartResponse = {
  id: string;
  items: Array<{
    id: string;
    quantity: number;
    productId: string;
    product: {
      id: string;
      name: string;
      imageUrl: string;
      price: number;
    };
  }>;
};

type CartPageProps = {
  initialCart: CartResponse;
};

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to load cart");
  }
  return (await response.json()) as CartResponse;
};

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getServerSession(context.req, context.res, authOptions);

  if (!session?.user?.email) {
    return {
      redirect: {
        destination: "/api/auth/signin",
        permanent: false,
      },
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user) {
    return {
      redirect: {
        destination: "/api/auth/signin",
        permanent: false,
      },
    };
  }

  const cart = await prisma.cart.findUnique({
    where: { userId: user.id },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              price: true,
            },
          },
        },
      },
    },
  });

  const initialCart: CartResponse = {
    id: cart?.id ?? "",
    items:
      cart?.items.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        productId: item.productId,
        product: {
          id: item.product.id,
          name: item.product.name,
          imageUrl: item.product.imageUrl,
          price: item.product.price,
        },
      })) ?? [],
  };

  return {
    props: {
      initialCart,
    },
  };
};

export default function CartPage({ initialCart }: CartPageProps) {
  const { data, error, isLoading, mutate } = useSWR<CartResponse>("/api/cart", fetcher, {
    fallbackData: initialCart,
  });

  const removeItem = async (productId: string) => {
    const response = await fetch("/api/cart", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId }),
    });

    if (response.ok) {
      await mutate();
    }
  };

  const total =
    data?.items.reduce((sum, item) => {
      return sum + item.product.price * item.quantity;
    }, 0) ?? 0;

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <Link className="text-sm underline" href="/">
          Back to catalog
        </Link>
        <AuthButtons />
      </header>

      <h1 className="mb-6 text-2xl font-bold">Your Cart</h1>

      {isLoading && <p>Loading cart...</p>}
      {error && <p>Unable to load cart.</p>}

      {!isLoading && !error && data?.items.length === 0 && <p>Your cart is empty.</p>}

      <section className="space-y-4">
        {data?.items.map((item) => (
          <article
            key={item.id}
            className="flex items-center justify-between rounded-lg border bg-white p-4"
            data-testid={`cart-item-${item.productId}`}
          >
            <div className="flex items-center gap-4">
              <img src={item.product.imageUrl} alt={item.product.name} className="h-16 w-16 rounded-md object-cover" />
              <div>
                <h2 className="font-semibold">{item.product.name}</h2>
                <p className="text-sm text-gray-600">${item.product.price.toFixed(2)}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                data-testid={`quantity-input-${item.productId}`}
                className="w-16 rounded-md border px-2 py-1 text-center"
                readOnly
                type="number"
                value={item.quantity}
              />
              <button
                data-testid={`remove-item-button-${item.productId}`}
                className="rounded-md border px-3 py-1 text-sm"
                onClick={() => removeItem(item.productId)}
                type="button"
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </section>

      <div className="mt-8 rounded-lg border bg-gray-50 p-4">
        <p className="text-lg font-semibold" data-testid="cart-total">
          Total: ${total.toFixed(2)}
        </p>
      </div>
    </main>
  );
}
