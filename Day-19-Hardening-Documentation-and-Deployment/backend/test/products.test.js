import assert from "node:assert/strict";
import { before, test } from "node:test";
import request from "supertest";
import { createApp } from "../app.js";

const sampleProduct = {
  id: 1,
  name: "Notebook",
  description: "A5 ruled",
  price: "4.50",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function createTestPool() {
  const products = new Map([[1, { ...sampleProduct }]]);
  let nextId = 2;

  return {
    async query(sql, values = []) {
      if (sql.includes("COUNT(*)")) {
        return { rows: [{ total: products.size }] };
      }
      if (sql.startsWith("SELECT") && sql.includes("LIMIT")) {
        const [limit, offset] = values;
        const rows = [...products.values()].slice(offset, offset + limit);
        return { rows };
      }
      if (sql.startsWith("SELECT")) {
        return { rows: products.has(values[0]) ? [products.get(values[0])] : [] };
      }
      if (sql.startsWith("INSERT")) {
        const product = {
          id: nextId++,
          name: values[0],
          description: values[1],
          price: String(values[2]),
          createdAt: sampleProduct.createdAt,
          updatedAt: sampleProduct.updatedAt,
        };
        products.set(product.id, product);
        return { rows: [product] };
      }
      if (sql.startsWith("UPDATE")) {
        const id = values[values.length - 1];
        const product = products.get(id);
        if (!product) return { rows: [] };
        const updated = { ...product };
        const fields = ["name", "description", "price"];
        for (const [index, value] of values.slice(0, -1).entries()) {
          const field = fields[index];
          updated[field] = field === "price" ? String(value) : value;
        }
        products.set(id, updated);
        return { rows: [updated] };
      }
      if (sql.startsWith("DELETE")) {
        const product = products.get(values[0]);
        products.delete(values[0]);
        return { rows: product ? [product] : [] };
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    },
  };
}

let api;
before(() => {
  api = request(createApp({ databasePool: createTestPool() }));
});

test("lists products with validated pagination metadata", async () => {
  const response = await api.get("/api/products?page=1&limit=1").expect(200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.length, 1);
  assert.deepEqual(response.body.meta.pagination, {
    page: 1,
    limit: 1,
    total: 1,
    totalPages: 1,
  });
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["x-frame-options"], "DENY");
  assert.equal(response.headers["referrer-policy"], "no-referrer");
  assert.equal(response.headers["x-powered-by"], undefined);
});

test("returns safe production errors and logs no database error message", async () => {
  const logged = [];
  const originalError = console.error;
  console.error = (...values) => logged.push(values);

  try {
    const secret = "sensitive-database-detail";
    const failingApi = request(
      createApp({
        databasePool: {
          async query() {
            const error = new Error(`Query failed: ${secret}`);
            error.code = "XX000";
            throw error;
          },
        },
        env: {
          NODE_ENV: "production",
          CORS_ORIGIN: "https://frontend.example",
        },
      }),
    );

    const response = await failingApi.get("/api/products").expect(500);
    assert.deepEqual(response.body, {
      success: false,
      error: { message: "An unexpected database or server error occurred." },
    });
    assert.doesNotMatch(JSON.stringify(response.body), /sensitive-database-detail/);
    assert.doesNotMatch(JSON.stringify(logged), /sensitive-database-detail/);
    assert.equal(logged[0][1].code, "XX000");
  } finally {
    console.error = originalError;
  }
});

test("supports create, fetch, update, and delete", async () => {
  const created = await api
    .post("/api/products")
    .send({ name: "Pen", description: "", price: 2.25 })
    .expect(201);
  const id = created.body.data.id;

  await api.get(`/api/products/${id}`).expect(200);
  const updated = await api
    .put(`/api/products/${id}`)
    .send({ name: "Blue pen" })
    .expect(200);
  assert.equal(updated.body.data.name, "Blue pen");

  const deleted = await api.delete(`/api/products/${id}`).expect(200);
  assert.equal(deleted.body.data.name, "Blue pen");
  await api.get(`/api/products/${id}`).expect(404);
});

test("rejects invalid input, identifiers, and pagination", async () => {
  const invalidProduct = await api
    .post("/api/products")
    .send({ name: " ", price: -1 })
    .expect(400);
  assert.match(invalidProduct.body.error.message, /non-empty/);

  const invalidPrice = await api
    .post("/api/products")
    .send({ name: "Pen", price: 1.234 })
    .expect(400);
  assert.match(invalidPrice.body.error.message, /two decimal places/);

  await api.get("/api/products?page=0").expect(400);
  await api.get("/api/products?limit=101").expect(400);
  await api.get("/api/products/1.5").expect(400);
});

test("returns a consistent error envelope for unknown routes and invalid JSON", async () => {
  const missing = await api.get("/api/unknown").expect(404);
  assert.equal(missing.body.success, false);
  assert.equal(typeof missing.body.error.message, "string");

  const invalidJson = await api
    .post("/api/products")
    .set("Content-Type", "application/json")
    .send("{")
    .expect(400);
  assert.match(invalidJson.body.error.message, /invalid JSON/);
});

test("allows the configured Angular development origin", async () => {
  const response = await api
    .get("/api/products")
    .set("Origin", "http://localhost:4200")
    .expect(200);
  assert.equal(
    response.headers["access-control-allow-origin"],
    "http://localhost:4200",
  );
});
