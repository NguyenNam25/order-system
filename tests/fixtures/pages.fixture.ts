import { test as base } from "./auth.fixture";
import { LoginPage } from "../pages/loginPage";
import { RegisterPage } from "../pages/registerPage";
import { Navigation } from "../pages/navigation";
import { CatalogPage } from "../pages/catalogPage";
import { ProductPage } from "../pages/productPage";
import { CartPage } from "../pages/cartPage";
import { CheckoutPage } from "../pages/checkoutPage";
import { OrdersPage } from "../pages/ordersPage";
import { AdminCategoriesPage } from "../pages/admin/categoriesPage";
import { AdminProductsPage } from "../pages/admin/productsPage";
import { AdminUsersPage } from "../pages/admin/usersPage";
import { AdminOrdersPage } from "../pages/admin/ordersPage";

type PageFixtures = {
  loginPage: LoginPage;
  registerPage: RegisterPage;
  navigation: Navigation;
  catalogPage: CatalogPage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  ordersPage: OrdersPage;
  adminCategoriesPage: AdminCategoriesPage;
  adminProductsPage: AdminProductsPage;
  adminUsersPage: AdminUsersPage;
  adminOrdersPage: AdminOrdersPage;
};

export const test = base.extend<PageFixtures>({
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  registerPage: async ({ page }, use) => { await use(new RegisterPage(page)); },
  navigation: async ({ page }, use) => { await use(new Navigation(page)); },
  catalogPage: async ({ page }, use) => { await use(new CatalogPage(page)); },
  productPage: async ({ page }, use) => { await use(new ProductPage(page)); },
  cartPage: async ({ page }, use) => { await use(new CartPage(page)); },
  checkoutPage: async ({ page }, use) => { await use(new CheckoutPage(page)); },
  ordersPage: async ({ page }, use) => { await use(new OrdersPage(page)); },
  adminCategoriesPage: async ({ page }, use) => { await use(new AdminCategoriesPage(page)); },
  adminProductsPage: async ({ page }, use) => { await use(new AdminProductsPage(page)); },
  adminUsersPage: async ({ page }, use) => { await use(new AdminUsersPage(page)); },
  adminOrdersPage: async ({ page }, use) => { await use(new AdminOrdersPage(page)); },
});

export { expect } from "@playwright/test";
