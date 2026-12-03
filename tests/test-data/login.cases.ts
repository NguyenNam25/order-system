export const roles = ["ADMIN", "USER"] as const;

export const invalidInputMessage = "Email hoặc mật khẩu không hợp lệ";

export const invalidCredentialsMessage = "Email hoặc password không đúng";

export const invalidInputs = [
    { name: "missing email", data: { password: "LoginApiTest123" } },
    { name: "missing password", data: { email: "admin@gmail.com" } },
    { name: "empty email", data: { email: "", password: "LoginApiTest123" } },
    { name: "blank email", data: { email: "   ", password: "LoginApiTest123" } },
    { name: "empty password", data: { email: "admin@gmail.com", password: "" } },
    { name: "numeric email", data: { email: 123, password: "LoginApiTest123" } },
    { name: "numeric password", data: { email: "admin@gmail.com", password: 123 } },
    { name: "null email", data: { email: null, password: "LoginApiTest123" } },
    { name: "null password", data: { email: "admin@gmail.com", password: null } },
    { name: "empty object", data: {} },
    { name: "array body", data: [] },
  ];

export const invalidLoginJsonBodies = [
    { name: "malformed JSON", body: '{"email":' },
    { name: "null body", body: "null" },
    { name: "string body", body: '"invalid"' },
  ];
