export const protectedRoutes = [
  ["GET", "/api/me"], ["GET", "/api/cart"], ["POST", "/api/cart"],
  ["PUT", "/api/cart/items/1"], ["DELETE", "/api/cart/items/1"], ["DELETE", "/api/cart/items"],
  ["GET", "/api/orders/me"], ["GET", "/api/orders"], ["POST", "/api/orders"],
  ["PATCH", "/api/orders/1"], ["DELETE", "/api/orders/1"],
  ["GET", "/api/users"], ["POST", "/api/users"], ["GET", "/api/users/1"],
  ["PUT", "/api/users/1"], ["PATCH", "/api/users/1"], ["DELETE", "/api/users/1"],
  ["PATCH", "/api/users/1/password"],
  ["POST", "/api/categories"], ["PUT", "/api/categories/1"], ["DELETE", "/api/categories/1"],
  ["POST", "/api/products"], ["PUT", "/api/products/1"], ["DELETE", "/api/products/1"],
  ["POST", "/api/products/1/images"], ["DELETE", "/api/products/1/images/1"],
  ["POST", "/api/uploads/products"],
] as const;

export const adminRoutes = protectedRoutes.filter(([, url]) =>
    url.startsWith("/api/products") || url.startsWith("/api/categories") || url.startsWith("/api/uploads") ||
    url === "/api/orders" || url === "/api/users" || url === "/api/users/1" || url === "/api/orders/1",
  ).filter(([method, url]) => !(url === "/api/orders" && method === "POST") &&
    !(url === "/api/orders/1" && method === "PATCH") &&
    !(url === "/api/users/1" && (method === "PUT" || method === "PATCH")));

export const tokenKinds = ["invalid", "expired", "string-user-id", "deleted-user"] as const;

export const sessionProtectedUrls = ["/api/me", "/api/cart", "/api/orders/me"];
