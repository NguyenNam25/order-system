export const TEST_PASSWORD = "ProjectTestPass123";
export const MISSING_ID = 2147483647;
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);

export const customerProfile = { fullname: "Test Customer", phone: "0901234567" };
export const accountNames = { ADMIN: "Test Admin", USER: customerProfile.fullname };
export const defaultProduct = { price: 125000, quantity: 10, description: "Product created by automated tests" };
export const defaultOrder = { receiverName: customerProfile.fullname, phone: customerProfile.phone, address: "Test address" };
export const registrationProfile = { fullname: "Nguyễn Văn An", phone: "0901234567", password: TEST_PASSWORD };
export const invalidRegistrationProfile = { fullname: "Customer 123", phone: "123", password: "123" };
export const delivery = { receiverName: "Test Recipient", phone: "0901234567", address: "Test delivery address" };
export const uiProduct = { price: 125000, quantity: 5, description: "Created through admin UI" };
export const uiCustomer = { fullname: "Unique Test Customer", phone: "0901234567", password: TEST_PASSWORD };
export const updatedCustomerName = "Updated Test Customer";
export const orderCustomerName = "Unique Order Customer";
export const cancellationReason = "Ordered by mistake";
export const returnReason = "Faulty product";
