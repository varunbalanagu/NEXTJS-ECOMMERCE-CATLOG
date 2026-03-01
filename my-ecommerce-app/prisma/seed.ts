import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const products = [
  {
    name: "Aurora Smartwatch",
    description: "Fitness and notification tracking smartwatch with 7-day battery.",
    price: 129.99,
    imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Nimbus Headphones",
    description: "Wireless noise-cancelling over-ear headphones for daily listening.",
    price: 199.0,
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Terra Backpack",
    description: "Water-resistant laptop backpack with ergonomic straps and 20L capacity.",
    price: 79.5,
    imageUrl: "https://images.unsplash.com/photo-1491637639811-60e2756cc1c7?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Echo Bluetooth Speaker",
    description: "Portable speaker with deep bass, IPX7 waterproof rating, and 12h playtime.",
    price: 59.99,
    imageUrl: "https://images.unsplash.com/photo-1589003077984-894e133dabab?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Lumen Desk Lamp",
    description: "Adjustable LED desk lamp with warm/cool brightness modes.",
    price: 34.25,
    imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Zen Mechanical Keyboard",
    description: "Compact mechanical keyboard with tactile switches and RGB backlight.",
    price: 110.0,
    imageUrl: "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Pulse Gaming Mouse",
    description: "Ergonomic gaming mouse with high-precision sensor and customizable DPI.",
    price: 49.9,
    imageUrl: "https://images.unsplash.com/photo-1563297007-0686b7003af7?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Orbit Phone Stand",
    description: "Foldable aluminum stand compatible with phones and small tablets.",
    price: 19.99,
    imageUrl: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Summit Hiking Boots",
    description: "Durable all-terrain boots designed for comfort and stability.",
    price: 139.95,
    imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Aero Running Shoes",
    description: "Lightweight running shoes with responsive cushioning.",
    price: 99.99,
    imageUrl: "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Canvas Tote Bag",
    description: "Reusable tote bag made from heavyweight organic cotton.",
    price: 22.0,
    imageUrl: "https://images.unsplash.com/photo-1594633313593-bab3825d0caf?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Voyage Carry-On",
    description: "Hard-shell cabin luggage with 360° spinner wheels.",
    price: 159.0,
    imageUrl: "https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?auto=format&fit=crop&w=900&q=80",
  },
];

async function main() {
  await prisma.user.upsert({
    where: { email: "test.user@example.com" },
    update: { name: "Test User" },
    create: {
      email: "test.user@example.com",
      name: "Test User",
    },
  });

  await prisma.product.deleteMany({});
  await prisma.product.createMany({ data: products });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
