const productColumns =
  'id, name, description, price, created_at AS "createdAt", updated_at AS "updatedAt"';

const updateColumns = {
  name: "name",
  description: "description",
  price: "price",
};

export function createProductService(pool) {
  return {
    async getProducts({ page, limit }) {
      const offset = (page - 1) * limit;
      const [productsResult, countResult] = await Promise.all([
        pool.query(
          `SELECT ${productColumns} FROM public.products
           ORDER BY id LIMIT $1 OFFSET $2`,
          [limit, offset],
        ),
        pool.query("SELECT COUNT(*)::int AS total FROM public.products"),
      ]);

      return {
        products: productsResult.rows,
        total: countResult.rows[0].total,
      };
    },

    async getProductById(id) {
      const result = await pool.query(
        `SELECT ${productColumns} FROM public.products WHERE id = $1`,
        [id],
      );
      return result.rows[0] ?? null;
    },

    async createProduct({ name, description, price }) {
      const result = await pool.query(
        `INSERT INTO public.products (name, description, price)
         VALUES ($1, $2, $3)
         RETURNING ${productColumns}`,
        [name, description, price],
      );
      return result.rows[0];
    },

    async updateProduct(id, updates) {
      const fields = Object.keys(updates);
      const assignments = fields.map(
        (field, index) => `${updateColumns[field]} = $${index + 1}`,
      );
      const values = fields.map((field) => updates[field]);
      values.push(id);

      const result = await pool.query(
        `UPDATE public.products
         SET ${assignments.join(", ")}, updated_at = NOW()
         WHERE id = $${values.length}
         RETURNING ${productColumns}`,
        values,
      );
      return result.rows[0] ?? null;
    },

    async deleteProduct(id) {
      const result = await pool.query(
        `DELETE FROM public.products WHERE id = $1 RETURNING ${productColumns}`,
        [id],
      );
      return result.rows[0] ?? null;
    },
  };
}
