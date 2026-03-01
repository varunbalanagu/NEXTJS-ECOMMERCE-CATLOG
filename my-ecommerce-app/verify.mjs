import { PrismaClient } from "@prisma/client";

const baseUrl = "http://localhost:3000";
process.env.DATABASE_URL = "postgresql://user:password@localhost:5432/ecommerce?schema=public";

const prisma = new PrismaClient();
const results = [];

function addResult(check, ok, detail) {
  results.push({ check, status: ok ? "PASS" : "FAIL", detail });
}

async function getText(url, options = {}) {
  const response = await fetch(url, options);
  const text = await response.text();
  return { response, text };
}

try {
  const user = await prisma.user.findUnique({ where: { email: "test.user@example.com" } });
  if (!user) {
    addResult("Seeded test user exists", false, "test.user@example.com not found");
    throw new Error("Seed user missing");
  }
  addResult("Seeded test user exists", true, user.id);

  const token = crypto.randomUUID().replaceAll("-", "");
  await prisma.session.create({
    data: {
      id: crypto.randomUUID().replaceAll("-", ""),
      sessionToken: token,
      userId: user.id,
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const products = await prisma.product.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
    take: 8,
  });

  const first = products[0];
  const seventh = products[6];

  {
    const { response, text } = await getText(`${baseUrl}/`);
    addResult("Home route 200", response.status === 200, `status=${response.status}`);
    addResult("Home SSR shows products", text.includes(first.name), `contains=${first.name}`);
    addResult(
      "Home testids present",
      text.includes('data-testid="search-input"') &&
        text.includes('data-testid="search-button"') &&
        text.includes('data-testid="pagination-next"') &&
        text.includes('data-testid="pagination-prev"'),
      "search + pagination"
    );
  }

  {
    const { response, text } = await getText(`${baseUrl}/?q=smartwatch`);
    addResult("Search SSR 200", response.status === 200, `status=${response.status}`);
    addResult("Search filters by q", text.includes("Aurora Smartwatch"), "q=smartwatch result visible");
  }

  {
    const { text: page1 } = await getText(`${baseUrl}/?page=1`);
    const { text: page2 } = await getText(`${baseUrl}/?page=2`);
    addResult("Pagination pages differ", page1 !== page2, "page1 vs page2 html");
    addResult("Pagination next link", page1.includes('/?q=&amp;page=2') || page1.includes('/?q=&page=2'), "next href");
    if (seventh) {
      addResult("Page2 contains later product", page2.includes(seventh.name), `contains=${seventh.name}`);
    }
  }

  {
    const { response, text } = await getText(`${baseUrl}/products/${first.id}`);
    addResult("Product detail 200", response.status === 200, `status=${response.status}`);
    addResult(
      "Detail testids present",
      text.includes('data-testid="product-name"') &&
        text.includes('data-testid="product-price"') &&
        text.includes('data-testid="product-description"') &&
        text.includes('data-testid="add-to-cart-button"'),
      "name/price/description/add"
    );
  }

  {
    const response = await fetch(`${baseUrl}/products/not-a-real-id`, { redirect: "manual" });
    addResult("Invalid product returns 404", response.status === 404, `status=${response.status}`);
  }

  {
    const response = await fetch(`${baseUrl}/api/cart`, { redirect: "manual" });
    addResult("Unauth /api/cart blocked", response.status === 401 || response.status === 403, `status=${response.status}`);
  }

  {
    const response = await fetch(`${baseUrl}/cart`, { redirect: "manual" });
    addResult(
      "Unauth /cart redirects",
      (response.status === 307 || response.status === 302) && response.headers.get("location")?.includes("/api/auth/signin"),
      `status=${response.status} location=${response.headers.get("location")}`
    );
  }

  const authHeaders = { Cookie: `next-auth.session-token=${token}`, "Content-Type": "application/json" };

  {
    const response = await fetch(`${baseUrl}/api/cart`, { headers: { Cookie: `next-auth.session-token=${token}` } });
    addResult("Auth GET /api/cart", response.status === 200, `status=${response.status}`);
  }

  {
    const response = await fetch(`${baseUrl}/api/cart`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ productId: 123 }),
    });
    addResult("POST /api/cart validation", response.status === 400, `status=${response.status}`);
  }

  {
    const response = await fetch(`${baseUrl}/api/cart`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ productId: first.id, quantity: 1 }),
    });
    const json = await response.json();
    const hasItem = JSON.stringify(json).includes(first.id);
    addResult("Auth POST /api/cart add", response.status === 200 && hasItem, `status=${response.status}`);
  }

  {
    const response = await fetch(`${baseUrl}/api/cart`, { headers: { Cookie: `next-auth.session-token=${token}` } });
    const json = await response.json();
    const hasItem = JSON.stringify(json).includes(first.id);
    addResult("Auth GET includes item", response.status === 200 && hasItem, `status=${response.status}`);
  }

  {
    const { response, text } = await getText(`${baseUrl}/cart`, { headers: { Cookie: `next-auth.session-token=${token}` }, redirect: "manual" });
    addResult("Auth /cart 200", response.status === 200, `status=${response.status}`);
    addResult(
      "Cart page testids present",
      text.includes(`data-testid="cart-item-${first.id}"`) &&
        text.includes(`data-testid="remove-item-button-${first.id}"`) &&
        text.includes(`data-testid="quantity-input-${first.id}"`) &&
        text.includes('data-testid="cart-total"'),
      "item/remove/quantity/total"
    );
  }

  {
    const response = await fetch(`${baseUrl}/api/cart`, {
      method: "DELETE",
      headers: authHeaders,
      body: JSON.stringify({ productId: first.id }),
    });
    const json = await response.json();
    const removed = !JSON.stringify(json).includes(first.id);
    addResult("Auth DELETE /api/cart", response.status === 200 && removed, `status=${response.status}`);
  }

  {
    const response = await fetch(`${baseUrl}/api/auth/providers`);
    const text = await response.text();
    addResult("Auth providers endpoint", response.status === 200 && text.includes('"github"'), `status=${response.status}`);
  }
} catch (error) {
  addResult("Verifier execution", false, error instanceof Error ? error.message : String(error));
} finally {
  await prisma.$disconnect();
}

const failed = results.filter((r) => r.status === "FAIL");
console.table(results);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) {
  console.log("Failed checks:");
  for (const f of failed) {
    console.log(`- ${f.check}: ${f.detail}`);
  }
  process.exitCode = 1;
}
