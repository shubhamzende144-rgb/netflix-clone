import { cp, mkdir } from "node:fs/promises";

const outputDirectory = "dist";
const staticFiles = [
  "index.html",
  "style.css",
  "script.js",
  "screenshot-protection.js",
  "data.json",
];

await mkdir(outputDirectory, { recursive: true });
await Promise.all(
  staticFiles.map((file) => cp(file, `${outputDirectory}/${file}`)),
);
