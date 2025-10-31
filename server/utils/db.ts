import { SQL, sql, StringChunk } from "drizzle-orm";
import type {
  AnyColumn,
  Column,
  GetColumnData,
  SQLChunk,
  SQLWrapper,
} from "drizzle-orm";

/**
 * Create a JSON object from key-value pairs using JSON_OBJECT.
 *
 * ## Examples
 *
 * ```ts
 * // Create a JSON object with product details
 * db.select({
 *   product: jsonObject({
 *     id: products.id,
 *     name: products.name,
 *     price: products.price
 *   })
 * }).from(products)
 * ```
 */
export function jsonObject<T extends Record<string, SQLWrapper>>(
  obj: T,
): SQL<{
  [K in keyof T]: T[K] extends Column ? GetColumnData<T[K], "raw">
  : T[K] extends SQL.Aliased<infer U> ? U
  : T[K] extends SQL<infer U> ? U
  : T[K];
}> {
  const pairs: SQLChunk[] = [];

  for (const [key, value] of Object.entries(obj)) {
    pairs.push(new StringChunk(`"${key}"`));
    pairs.push(new StringChunk(", "));
    pairs.push(value);
    pairs.push(new StringChunk(", "));
  }

  // Remove the last comma and space
  if (pairs.length > 0) {
    pairs.pop();
  }

  return new SQL([
    new StringChunk("JSON_OBJECT("),
    ...pairs,
    new StringChunk(")"),
  ]) as SQL<{
    [K in keyof T]: T[K] extends Column ? GetColumnData<T[K], "raw">
    : T[K] extends SQL.Aliased<infer U> ? U
    : T[K] extends SQL<infer U> ? U
    : T[K];
  }>;
}

/**
 * Create a JSON array aggregation using JSON_ARRAYAGG.
 *
 * ## Examples
 *
 * ```ts
 * // Aggregate order items as JSON array
 * db.select({
 *   items: jsonArrayAgg(
 *     jsonObject({
 *       productId: orderItem.productId,
 *       amount: orderItem.amount
 *     })
 *   )
 * }).from(orderItem)
 * ```
 */
export function jsonArrayAgg<T extends Column>(
  expression: T,
): SQL<GetColumnData<T, "raw">[]>;
export function jsonArrayAgg<T>(expression: SQLWrapper): SQL<T[]>;
export function jsonArrayAgg<T>(expression: SQL<T>): SQL<T[]>;
export function jsonArrayAgg<T extends SQLWrapper>(
  expression: Exclude<T, AnyColumn>,
): SQL<unknown[]>;
export function jsonArrayAgg(expression: SQLWrapper): SQL<unknown[]> {
  return sql`JSON_ARRAYAGG(${expression})` as any;
}

/**
 * Create a subquery using SQL.select.
 *
 * ## Examples
 *
 * ```ts
 * // Create a subquery to get product images
 * db.select({
 *   images: subSelect(
 *     db
 *       .select({
 *         select: jsonArrayAgg(
 *           jsonObject({
 *             id: productImage.fileId,
 *             order: productImage.order,
 *           }),
 *         ),
 *       })
 *       .from(productImage)
 *       .where(
 *         and(
 *           eq(productImage.productId, query.data.id),
 *           isNotNull(productImage.order),
 *         ),
 *       ),
 *   )
 * }).from(product)
 * ```
 */
export function subSelect<
  TQ extends {
    _:
      | { selection: { select: SQLWrapper } }
      | { selectedFields: { select: SQLWrapper } };
  },
  TOptional extends boolean = false,
>(
  query: TQ,
  _optional?: TOptional,
): TQ extends { _: { selection: { select: infer T } } } ?
  TOptional extends true ?
    T extends Column ? SQL<GetColumnData<T, "raw"> | null>
    : T extends SQL.Aliased<infer U> ? SQL<U | null>
    : T extends SQL<infer U> ? SQL<U | null>
    : "error foo"
  : T
: TQ extends { _: { selectedFields: { select: infer T } } } ?
  TOptional extends true ?
    T extends Column ? SQL<GetColumnData<T, "raw"> | null>
    : T extends SQL.Aliased<infer U> ? SQL<U | null>
    : T extends SQL<infer U> ? SQL<U | null>
    : "error foo"
  : T
: "error bar" {
  return sql`${query}` as any;
}
