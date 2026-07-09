import { rmSync, existsSync } from "node:fs";

const target = ".next";

if (!existsSync(target)) {
  process.exit(0);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

for (let attempt = 1; attempt <= 8; attempt += 1) {
  try {
    rmSync(target, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 400,
    });
    process.exit(0);
  } catch (error) {
    if (attempt === 8) {
      console.error(`Failed to remove ${target}:`, error);
      process.exit(1);
    }
    await sleep(500 * attempt);
  }
}
