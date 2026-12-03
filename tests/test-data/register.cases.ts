export const invalidFields = [
    { name: "empty full name", field: "fullname", value: "" },
    { name: "full name containing numbers", field: "fullname", value: "Customer 123" },
    { name: "invalid email", field: "email", value: "not-an-email" },
    { name: "empty phone", field: "phone", value: "" },
    { name: "short phone", field: "phone", value: "0901" },
    { name: "non-numeric phone", field: "phone", value: "09abcdefgh" },
    { name: "short password", field: "password", value: "Ab123" },
    { name: "numeric-only password", field: "password", value: "123456789" },
    { name: "password with spaces", field: "password", value: "Abc 1234" },
    { name: "null password", field: "password", value: null },
  ];

export const invalidRegistrationBodies = ["{", "null", "[]", "{}", '"text"'];
