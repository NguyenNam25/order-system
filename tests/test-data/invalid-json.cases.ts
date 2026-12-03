export const invalidJsonBodies = ["{", "null", "[]", '"text"'];

export function jsonMutationEndpoints(ids: { productId: number; categoryId: number; userId: number; orderId: number; itemId: number }) {
  return [
    ["POST", "/api/categories"], ["PUT", `/api/categories/${ids.categoryId}`],
    ["POST", "/api/products"], ["PUT", `/api/products/${ids.productId}`],
    ["POST", `/api/products/${ids.productId}/images`],
    ["POST", "/api/users"], ["PUT", `/api/users/${ids.userId}`], ["PATCH", `/api/users/${ids.userId}`],
    ["PATCH", `/api/users/${ids.userId}/password`], ["POST", "/api/cart"],
    ["PUT", `/api/cart/items/${ids.itemId}`], ["POST", "/api/orders"], ["PATCH", `/api/orders/${ids.orderId}`],
  ] as const;
}
