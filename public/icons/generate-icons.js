import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const files = [
  {
    input: path.join(__dirname, "driftlizrd-1024.png"),
    name: "driftlizrd",
  },
  {
    input: path.join(__dirname, "northline-1024.png"),
    name: "northline",
  },
];

const sizes = [
  { size: 192, suffix: "192" },
  { size: 512, suffix: "512" },
  { size: 192, suffix: "192-maskable" },
  { size: 512, suffix: "512-maskable" },
  { size: 180, suffix: "180-ios" },
];

async function run() {
  for (const file of files) {
    for (const s of sizes) {
      const outputPath = path.join(
        __dirname,
        `${file.name}-${s.suffix}.png`
      );

      await sharp(file.input)
        .resize(s.size, s.size)
        .toFile(outputPath);

      console.log(`Created: ${outputPath}`);
    }
  }
}

run().then(() => console.log("🔥 Icons generated"));