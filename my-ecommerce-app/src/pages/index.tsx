import Link from "next/link";
import { GetServerSideProps } from "next";

import AuthButtons from "@/components/AuthButtons";
import ProductCard from "@/components/ProductCard";
import prisma from "@/lib/prisma";

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
};

type HomePageProps = {
  products: Product[];
  currentPage: number;
  hasNextPage: boolean;
  query: string;
};

const PAGE_SIZE = 6;

export const getServerSideProps: GetServerSideProps<HomePageProps> = async (context) => {
  const searchQuery = typeof context.query.q === "string" ? context.query.q.trim() : "";
  const parsedPage = typeof context.query.page === "string" ? Number.parseInt(context.query.page, 10) : 1;
  const currentPage = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;

  const whereClause = searchQuery
    ? {
        OR: [
          { name: { contains: searchQuery, mode: "insensitive" as const } },
          { description: { contains: searchQuery, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [products, totalProducts] = await Promise.all([
    prisma.product.findMany({
      where: whereClause,
      orderBy: { createdAt: "asc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        imageUrl: true,
      },
    }),
    prisma.product.count({ where: whereClause }),
  ]);

  return {
    props: {
      products,
      currentPage,
      hasNextPage: currentPage * PAGE_SIZE < totalProducts,
      query: searchQuery,
    },
  };
};

export default function HomePage({ products, currentPage, hasNextPage, query }: HomePageProps) {
  const previousPage = currentPage > 1 ? currentPage - 1 : 1;
  const nextPage = currentPage + 1;

  const previousHref = `/?q=${encodeURIComponent(query)}&page=${previousPage}`;
  const nextHref = `/?q=${encodeURIComponent(query)}&page=${nextPage}`;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">E-Commerce Catalog</h1>
          <p className="text-sm text-gray-600">Server-side rendered products with secure cart APIs</p>
        </div>
        <div className="flex items-center gap-3">
          <Link className="rounded-md border px-4 py-2 text-sm" href="/cart">
            Cart
          </Link>
          <AuthButtons />
        </div>
      </header>

      <form action="/" className="mb-8 flex flex-wrap gap-3" method="GET">
        <input
          className="min-w-[220px] flex-1 rounded-md border px-3 py-2"
          data-testid="search-input"
          defaultValue={query}
          name="q"
          placeholder="Search products"
          type="text"
        />
        <input name="page" type="hidden" value="1" />
        <button
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
          data-testid="search-button"
          type="submit"
        >
          Search
        </button>
      </form>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </section>

      <div className="mt-8 flex items-center justify-between">
        <Link
          className={`rounded-md border px-4 py-2 text-sm ${currentPage <= 1 ? "pointer-events-none opacity-50" : ""}`}
          data-testid="pagination-prev"
          href={previousHref}
        >
          Previous Page
        </Link>
        <span className="text-sm text-gray-600">Page {currentPage}</span>
        <Link
          className={`rounded-md border px-4 py-2 text-sm ${!hasNextPage ? "pointer-events-none opacity-50" : ""}`}
          data-testid="pagination-next"
          href={nextHref}
        >
          Next Page
        </Link>
      </div>
    </main>
  );
}
