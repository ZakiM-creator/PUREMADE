import { spawnSync } from "node:child_process";
import { normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const demoUrl = "http://localhost:8081/";

function projectPath(path) {
  const normalized = normalize(resolve(path));
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}

async function existingServer() {
  let response;
  try {
    response = await fetch(new URL("status", demoUrl), { signal: AbortSignal.timeout(3000) });
  } catch (error) {
    if (error.cause?.code === "ECONNREFUSED") return "stopped";
    return "unknown";
  }

  const root = response.headers.get("x-react-native-project-root");
  if (!response.ok || !root || (await response.text()).trim() !== "packager-status:running") {
    return "other";
  }
  return projectPath(decodeURIComponent(root)) === projectPath(projectRoot) ? "puremade" : "other";
}

const status = await existingServer();
if (status === "puremade") {
  console.log(`Server demo PUREMADE sudah aktif. Buka ${demoUrl} di Microsoft Edge.`);
} else if (status === "stopped") {
  const result = spawnSync(process.execPath, [
    "--max-old-space-size=3072",
    resolve(projectRoot, "node_modules", "expo", "bin", "cli"),
    "start", "--localhost", "--port", "8081", "--max-workers", "2",
    ...process.argv.slice(2),
  ], { cwd: projectRoot, stdio: "inherit" });
  if (result.error) console.error(result.error.message);
  process.exitCode = result.status ?? (result.signal === "SIGINT" ? 130 : 1);
} else {
  console.error(status === "other"
    ? "Port 8081 sudah digunakan layanan lain. Bebaskan port 8081 sebelum memulai server demo."
    : "Status port 8081 belum bisa diperiksa. Coba lagi beberapa detik.");
  process.exitCode = 1;
}
