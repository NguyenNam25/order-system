# Kiểm thử order-system

## Chuẩn bị

```powershell
npm ci
npx playwright install chromium
docker compose up -d
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
```

`.env` cần có `DATABASE_URL` và `JWT_SECRET`. Với cấu hình Docker hiện tại, database `order_system` được mở tại `localhost:5434`. Prisma Client trong test và Next.js phải kết nối cùng một database.

Playwright tự chạy `npm run dev` nếu chưa có ứng dụng ở `http://localhost:3000`. Nếu vừa sửa `.env`, hãy khởi động lại server đang chạy để tránh dùng kết nối Prisma cũ.

## Các lệnh

| Lệnh | Nội dung |
| --- | --- |
| `npm test` | Unit test, sau đó toàn bộ API và UI |
| `npm run test:unit` | Validation, xử lý JSON, mã đơn hàng, định dạng và đọc dữ liệu |
| `npm run test:api` | API HTTP thật với database thật |
| `npm run test:ui` | Giao diện Chromium |
| `npm run test:headed` | Toàn bộ Playwright với cửa sổ trình duyệt |
| `npm run test:report` | Mở báo cáo HTML của lượt Playwright gần nhất |
| `npx playwright test tests/e2e/api/orders.spec.ts` | Riêng trạng thái đơn hàng và tồn kho |
| `npx playwright test tests/e2e/ui/login.spec.ts` | Riêng đăng nhập theo dữ liệu JSON |

Mặc định: 2 worker, không retry ở local; 1 worker và tối đa 2 retry trên CI. Có thể ghi đè bằng `--workers=4 --retries=2`. Trace được ghi khi retry lần đầu; screenshot được ghi khi UI test lỗi. Kết quả nằm trong `playwright-report/` và `test-results/`.

## Theo dõi từng bước chạy

Các test API/UI dùng `test.step()` cho những bước chuẩn bị dữ liệu, gửi request, thao tác giao diện và kiểm tra kết quả. List reporter đã bật `printSteps: true`, nên terminal hiển thị tên và thời gian của từng bước ngay khi chạy. Trong báo cáo HTML, mở một test và xem mục **Test Steps** để biết bước nào đã qua hoặc lỗi.

Để dễ đọc tiến trình theo thứ tự, chạy một nhóm với một worker:

```powershell
npx playwright test tests/e2e/ui/shopping.spec.ts --workers=1
npm run test:report
```

Khi thêm test, đặt tên step theo hành động cụ thể. Giá trị cần dùng ở bước sau được trả về từ `test.step`, ví dụ:

```ts
const product = await test.step("Chuẩn bị sản phẩm kiểm thử", async () => {
  return data.createProduct();
});

await test.step("Mở chi tiết sản phẩm", async () => {
  await productPage.goto(product.id);
});

await test.step("Kiểm tra tên sản phẩm", async () => {
  await expect(productPage.heading).toHaveText(product.name);
});
```

Các ca kiểm tra đồng thời vẫn dùng `Promise.all` bên trong step để giữ nguyên tình huống tranh chấp. Unit test tiếp tục dùng `describe`/`test` của `node:test`; `test.step()` thuộc Playwright.

## Hook và vòng đời fixture

| Thành phần | Công việc hiện tại |
| --- | --- |
| `beforeEach` trong nhóm login UI | Mở trang đăng nhập trước mỗi test |
| `beforeEach` trong các nhóm tài khoản của API login | Tạo tài khoản ADMIN/USER riêng cho ca cần tài khoản để gọi API |
| `beforeEach` trong nhóm admin | Tạo phiên ADMIN riêng và đăng nhập trước mỗi test quản trị |
| `beforeEach` trong nhóm shopping | Tạo phiên USER riêng và đăng nhập trước mỗi test mua hàng/đơn hàng |
| `afterEach` tại entry point fixture | Đính kèm `failure-context.json` khi kết quả test khác kỳ vọng, gồm tên test, project, retry, worker và thông báo lỗi |
| Fixture `data` theo test | Tạo dữ liệu riêng và dọn trong `finally` sau khi test/hook chạy xong |
| Fixture `userRequest`/`adminRequest` theo test | Tạo context API đã đăng nhập và `dispose` khi kết thúc |
| Fixture `db` theo worker | Kết nối Prisma lúc worker cần DB, ngắt kết nối khi worker kết thúc |

`beforeAll`/`afterAll` chỉ cần khi một suite thực sự có tài nguyên dùng chung. Bộ hiện tại để kết nối DB cho worker fixture quản lý; account, cookie, cart và order luôn tách theo test để hỗ trợ chạy song song và retry. Vì vậy không tạo thêm `beforeAll`/`afterAll` rỗng hoặc chia sẻ `page`/phiên đăng nhập giữa các test.

Không gọi lại `data.cleanup()` trong `afterEach`: fixture đã đảm bảo cleanup kể cả khi assertion hoặc hook lỗi. `afterEach` chỉ bổ sung thông tin chẩn đoán, không khởi tạo `page`, nên các test API vẫn chạy mà không mở trình duyệt. Tên hook và các `test.step` bên trong xuất hiện trong báo cáo Playwright.

## Phạm vi kiểm tra

| Nhóm | Các tình huống chính |
| --- | --- |
| Đăng nhập / phiên | ADMIN, USER, cookie HttpOnly/SameSite/path, `/me`, sai mật khẩu, email lạ, JSON lỗi, đăng xuất, JWT lỗi/hết hạn, tài khoản khóa/xóa |
| Phân quyền | Các API được bảo vệ trả 401 cho khách; các thao tác quản trị trả 403 cho USER; không nâng quyền bằng JWT hoặc body |
| Đăng ký | Tạo USER, bcrypt, email trùng, không cho tự chọn ADMIN, validation tên/email/điện thoại/mật khẩu |
| Người dùng | CRUD của admin, lọc role, tự cập nhật hồ sơ, chặn cập nhật người khác, đổi mật khẩu/reset theo quyền |
| Danh mục / sản phẩm | CRUD, public list/detail, tên trùng, dữ liệu sai, ID sai/không tồn tại, quan hệ ngăn xóa |
| Giỏ hàng | Thêm/gộp số lượng, cập nhật, chọn/xóa item, xóa hết, tồn kho, quyền sở hữu |
| Checkout | Giá/tổng từ server, chỉ mua item được chọn, giỏ hàng thay đổi, tồn kho thay đổi, rollback và lịch sử theo chủ sở hữu |
| Đơn hàng | Đủ 128 cặp chuyển trạng thái cho ADMIN/USER, lý do hủy/trả, lọc trạng thái, refund/exchange, xóa đơn và hoàn tồn kho |
| Đồng thời | Xác nhận trùng, tranh chấp đơn vị tồn cuối, xác nhận đồng thời với hủy, rollback nhiều sản phẩm |
| Ảnh | MIME, dung lượng, upload/đọc/xóa file, liên kết đúng sản phẩm, xóa ảnh cùng sản phẩm, filename không an toàn |
| UI | Đăng ký, redirect an toàn/phân quyền, phiên sau reload/logout, catalog, số lượng, giỏ hàng, checkout, hủy/nhận/trả hàng và quản trị |
| Unit | Quy tắc validation, xác nhận mật khẩu, parser JSON, tính duy nhất mã đơn, định dạng, đọc JSON/CSV/Excel |

Email sai định dạng ở UI được kiểm tra bằng `HTMLInputElement.validity.typeMismatch`: popup native không có locator DOM. API hiện trả 401 cho email không có trong database, kể cả email sai định dạng; dữ liệu thiếu hoặc sai kiểu trả 400.

## Dữ liệu và cách viết thêm test

Tất cả spec Playwright dùng chung entry point `tests/fixtures/test.ts`. Cấu trúc:

```text
tests/
  fixtures/
    test.ts              # Entry point dùng trong các spec
    data.fixture.ts      # Kết nối Prisma theo worker, setup/teardown dữ liệu
    dataFactory.ts       # Tạo và dọn dữ liệu động thuộc riêng từng test
    auth.fixture.ts      # Account, userRequest/adminRequest và signIn cho UI
    pages.fixture.ts     # Khởi tạo và inject các Page Object
  hooks/
    diagnostics.ts       # Đính kèm thông tin khi test lỗi
  pages/
    loginPage.ts
    registerPage.ts
    navigation.ts
    catalogPage.ts
    productPage.ts
    cartPage.ts
    checkoutPage.ts
    ordersPage.ts
    admin/               # Categories, products, users, orders
  test-data/
    common.ts            # Giá trị mặc định và dữ liệu dùng chung
    *.cases.ts           # Các bộ tình huống API, UI và unit theo chức năng
    user-login-data.json # Dữ liệu đăng nhập UI do bạn quản lý
  e2e/api/               # Gửi request và kiểm tra kết quả API
  e2e/ui/                # Chạy tình huống qua Page Object và assertion
  unit/                  # Test schema và các hàm xử lý
  utils/                 # Helper đăng nhập API, đọc JSON/CSV/Excel
```

Fixture quản lý vòng đời dữ liệu và phiên; Page Object chứa locator/thao tác giao diện; test-data chứa các bộ dữ liệu và tình huống. Spec giữ phần phối hợp luồng và assertion. Không còn locator `getByRole`, `getByLabel`, CSS hay `evaluate` viết trực tiếp trong spec UI.

Mỗi test mới có tên/email bắt đầu bằng `pw-<uuid>`, account riêng, cookie context riêng và tự dọn order, cart, user, product, category, upload do chính test tạo trong `finally`, kể cả khi assertion lỗi. Không có thao tác xóa toàn bộ bảng hay reset database. Dữ liệu cố ý không có ảnh giúp phát hiện lỗi render ở trang đơn hàng quản trị.

File `tests/e2e/ui/login.spec.ts` vẫn đọc các tình huống bạn quản lý tại `tests/test-data/user-login-data.json`; hai account có `expected: "success"` cần tồn tại và đúng mật khẩu như dữ liệu JSON. Các test API login và các nhóm test mới tự tạo account, không phụ thuộc hai account này.

Ví dụ test API với một khách hàng riêng:

```ts
import { test, expect } from "@/tests/fixtures/test";

test("Khách hàng mới có giỏ hàng trống", async ({ userRequest }) => {
  const response = await userRequest.get("/api/cart");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ cart: null });
});
```

`userRequest` và `adminRequest` đã đăng nhập. `data` cung cấp `createUser`, `createCategory`, `createProduct`, `createCartItem`, `createOrder`, `email`, `name` và `trackUpload`. Khi tạo dữ liệu bằng API, lấy email/tên từ `data.email()` / `data.name(...)` trước khi gửi request để teardown vẫn tìm và dọn được bản ghi nếu assertion sau đó lỗi.

Ví dụ test UI dùng fixture và Page Object:

```ts
import { test, expect } from "@/tests/fixtures/test";

test("Khách hàng mới thấy giỏ hàng trống", async ({ user, signIn, cartPage }) => {
  await signIn(user);
  await cartPage.goto();
  await expect(cartPage.emptyHeading).toBeVisible();
});
```

Khi giao diện đổi, sửa locator tại `pages/`. Khi thêm dữ liệu kiểm thử, sửa/thêm `test-data/<chức-năng>.cases.ts` hoặc JSON. Khi thay đổi setup/cleanup, sửa `fixtures/`. API spec dùng `request` hoặc các request context đã xác thực, không cần Page Object vì không thao tác DOM.

Unit/API/UI test hiện chạy trên Chromium và môi trường local. Bộ này không thay thế kiểm thử tải, kiểm thử nhiều trình duyệt/thiết bị hay kiểm tra môi trường production. Các tính năng chưa triển khai như yêu thích sản phẩm, thanh toán online và tìm kiếm trên thanh điều hướng chưa có kiểm tra nghiệp vụ.

## Bộ regression cũ

`tests/orders-api.test.ts` và `npm run test:orders` được giữ lại. Bộ này tự chạy `next start` trên cổng tạm nên cần `npm run build` mới trước khi chạy; nó dùng database trong `.env` và có cleanup riêng. Các nghiệp vụ của bộ này cũng đã được tách thành test Playwright theo nhóm để chạy cùng `npm test`.
