import path from "node:path";
import { readData } from "../utils/dataReader";

type LoginScenario = {
  email: string;
  password: string;
  role: "ADMIN" | "USER";
  expected: "success" | "fail" | "invalid-email";
  run: "yes" | "no";
};

export const uiLoginCases = readData(
  path.resolve(__dirname, "user-login-data.json"),
) as LoginScenario[];
