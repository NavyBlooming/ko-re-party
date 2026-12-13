// body.html の /*CLIENT*/ に client.js を差し込み、Worker が配る src/page.js を作る
import { readFileSync, writeFileSync } from "node:fs";
const body = readFileSync("body.html", "utf8").replace("/*CLIENT*/", () => readFileSync("client.js", "utf8"));
const html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"></head><body>' + body + "</body></html>";
writeFileSync("src/page.js", "export default " + JSON.stringify(html) + ";\n");
