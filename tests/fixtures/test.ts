// Single entry point: database/data -> accounts/sessions -> page objects.
import { test } from "./pages.fixture";
import { attachFailureContext } from "../hooks/diagnostics";

test.afterEach("Lưu thông tin chẩn đoán nếu test lỗi", async ({}, testInfo) => {
  await attachFailureContext(testInfo);
});

export { test };
export { expect } from "./pages.fixture";
