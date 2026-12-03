import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import * as XLSX from "xlsx";
import { parseJsonObject } from "../../lib/parse-json-object";
import { generateOrderCode } from "../../lib/generate-code";
import { formatDate, formatUSD, formatVND } from "../../lib/format";
import { readData } from "../utils/dataReader";
import { invalidObjectBodies } from "../test-data/validation.cases";

describe("JSON object parser", () => {
  test("Parses objects without losing nested values", async () => {
    const body = { email: "a@example.com", items: [1, 2], nested: { active: true } };
    assert.deepEqual(await parseJsonObject(new Request("http://localhost", { method: "POST", body: JSON.stringify(body) })), body);
  });
  for (const body of invalidObjectBodies) {
    test(`Returns null for ${JSON.stringify(body)}`, async () => {
      assert.equal(await parseJsonObject(new Request("http://localhost", { method: "POST", body })), null);
    });
  }
});

test("Order codes have date, uppercase base36 IDs, and no collisions across order IDs", () => {
  const codes = Array.from({ length: 1000 }, (_, index) => generateOrderCode(index + 1));
  assert.equal(new Set(codes).size, 1000);
  assert.ok(codes.every((code) => /^ORD-\d{6}-A[0-9A-Z]{6,}$/.test(code)));
  assert.ok(generateOrderCode(36).endsWith("A000010"));
});

test("Price and date formatters handle zero and regular values", () => {
  assert.match(formatVND(125000), /125\.000/);
  assert.match(formatVND(0), /0/);
  assert.equal(formatUSD(1250.5), "$1,250.50");
  assert.equal(formatDate(new Date(2026, 10, 19, 12)), "19/11/2026");
});

test("Data reader loads JSON, quoted CSV and an explicitly named Excel sheet", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "order-system-readers-"));
  try {
    const json = path.join(directory, "login.JSON");
    await writeFile(json, JSON.stringify([{ email: "a@example.com" }]));
    assert.deepEqual(readData(json), [{ email: "a@example.com" }]);
    const csv = path.join(directory, "login.csv");
    await writeFile(csv, 'email,note\na@example.com,"value, with comma"\n\n');
    assert.deepEqual(readData(csv), [{ email: "a@example.com", note: "value, with comma" }]);
    const excel = path.join(directory, "login.xlsx");
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{ email: "a@example.com", run: "yes" }]), "Accounts");
    XLSX.writeFile(workbook, excel);
    assert.deepEqual(readData(excel, "Accounts"), [{ email: "a@example.com", run: "yes" }]);
    assert.throws(() => readData(path.join(directory, "missing.json")), /ENOENT/);
    assert.throws(() => readData(path.join(directory, "file.txt")), /Unsupported file type/);
  } finally {
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir()));
    await rm(directory, { recursive: true, force: true });
  }
});
