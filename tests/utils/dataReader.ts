import path from "path";
import { readCSV } from "./csvReader";
import { readExcel } from "./excelReader";
import fs from "fs";

export function readData(filePath: string, sheetName?: string) {
  const ext = path.extname(filePath).toLowerCase();

  switch (ext) {
    case ".csv":
      console.log(".. I AM READING CSV ..");
      return readCSV(filePath);

    case ".xlsx":
      console.log(".. I AM READING EXCEL ..");
      return readExcel(filePath, sheetName || "Sheet1");

    case ".json":
      console.log(".. I AM READING JSON ..");
      const JSONData = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(JSONData);

    default:
      throw new Error(`Unsupported file type: ${ext}`);
  }
}
