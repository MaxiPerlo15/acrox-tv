import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { PROGRAMS } from "../../src/domain/programs.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
test("Alta Data and Más que Nutrición have no confirmed sponsors in the registry", () => {
  const altaData = PROGRAMS.find(({ slug }) => slug === "alta-data-te-tire");
  const nutrition = PROGRAMS.find(({ slug }) => slug === "mas-que-nutricion");
  assert.ok(altaData);
  assert.ok(nutrition);
  assert.equal(nutrition.sponsors, undefined);
  assert.equal(altaData.sponsors, nutrition.sponsors);
});

test("the existing sponsor logo assets are retained but not assigned", async () => {
  const files = ["pinar-tenis.webp", "magnus.webp", "fg-beauty.webp", "san-jose.webp", "sharol-moda.webp"];
  for (const logo of files) {
    const file = path.join(root, "public", "programs", "sponsors", "alta-data", logo);
    const bytes = await readFile(file);
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, 1254);
    assert.equal(metadata.height, 1254);
    assert.equal(metadata.hasAlpha, true);
  }
});
