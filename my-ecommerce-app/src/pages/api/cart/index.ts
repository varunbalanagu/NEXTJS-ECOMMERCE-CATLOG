import { z } from "zod";
import type { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";

import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

const addItemSchema = z.object({
  productId: z.string().min(1, "productId is required"),
  quantity: z.number().int().min(1, "quantity must be at least 1"),
});

const removeItemSchema = z.object({
  productId: z.string().min(1, "productId is required"),
});

const getOrCreateCart = async (userId: string) => {
  const existingCart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  if (existingCart) {
    return existingCart;
  }

  return prisma.cart.create({
    data: {
      userId,
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);

  if (!session?.user?.email) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (req.method === "GET") {
    const cart = await getOrCreateCart(user.id);
    return res.status(200).json(cart);
  }

  if (req.method === "POST") {
    const parsed = addItemSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request body" });
    }

    const cart = await getOrCreateCart(user.id);

    const product = await prisma.product.findUnique({
      where: { id: parsed.data.productId },
    });

    if (!product) {
      return res.status(400).json({ error: "Product not found" });
    }

    await prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId: parsed.data.productId,
        },
      },
      update: {
        quantity: {
          increment: parsed.data.quantity,
        },
      },
      create: {
        cartId: cart.id,
        productId: parsed.data.productId,
        quantity: parsed.data.quantity,
      },
    });

    const updatedCart = await getOrCreateCart(user.id);
    return res.status(200).json(updatedCart);
  }

  if (req.method === "DELETE") {
    const parsed = removeItemSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request body" });
    }

    const cart = await getOrCreateCart(user.id);

    await prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
        productId: parsed.data.productId,
      },
    });

    const updatedCart = await getOrCreateCart(user.id);
    return res.status(200).json(updatedCart);
  }

  return res.status(405).json({ error: "Method not allowed" });
}
