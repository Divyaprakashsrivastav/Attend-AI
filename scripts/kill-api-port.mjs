/**
 * Free the API port before starting the FastAPI dev server.
 * On Windows, orphaned uvicorn reload processes can stack on the same port;
 * requests then hit a stale auth-only build that returns 404 for /api/v1/classes.
 */
import { execSync } from "node:child_process";

const PORT = process.env.API_PORT ?? "8002";

function sleepMs(ms) {
  if (process.platform === "win32") {
    try {
      execSync(`powershell -Command "Start-Sleep -Milliseconds ${ms}"`, {
        stdio: "ignore",
        shell: true,
      });
    } catch {
      // ignore
    }
    return;
  }
  execSync(`sleep ${Math.max(1, Math.round(ms / 1000))}`, {
    stdio: "ignore",
    shell: true,
  });
}

function getListeningPids() {
  if (process.platform === "win32") {
    try {
      const output = execSync(`netstat -ano | findstr :${PORT}`, {
        encoding: "utf8",
        shell: true,
      });
      return new Set(
        output
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line.includes("LISTENING"))
          .map((line) => line.split(/\s+/).pop())
          .filter((pid) => pid && pid !== "0"),
      );
    } catch {
      return new Set();
    }
  }

  try {
    const output = execSync(`lsof -ti tcp:${PORT}`, {
      encoding: "utf8",
      shell: true,
    });
    return new Set(output.split(/\s+/).filter(Boolean));
  } catch {
    return new Set();
  }
}

function killPid(pid) {
  if (process.platform === "win32") {
    execSync(`taskkill /F /T /PID ${pid}`, { stdio: "ignore", shell: true });
    return;
  }
  execSync(`kill -9 ${pid}`, { stdio: "ignore", shell: true });
}

function killWithKillPort() {
  try {
    execSync(`npx kill-port ${PORT}`, { stdio: "ignore", shell: true });
  } catch {
    // Port may already be free.
  }
}

for (let attempt = 0; attempt < 8; attempt += 1) {
  killWithKillPort();
  const pids = getListeningPids();
  if (pids.size === 0) break;

  for (const pid of pids) {
    try {
      killPid(pid);
    } catch {
      // Process may have already exited.
    }
  }
  sleepMs(400);
}

const remaining = getListeningPids();
if (remaining.size > 0) {
  console.error(
    `Port ${PORT} is still in use by PID(s): ${[...remaining].join(", ")}`,
  );
  process.exit(1);
}
