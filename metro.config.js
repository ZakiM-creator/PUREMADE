const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

if (process.env.NODE_ENV === "development") {
  config.maxWorkers = Math.min(config.maxWorkers, 2);
}

// expo-sqlite loads its WebAssembly module on web.
config.resolver.assetExts.push("wasm");

// Required by expo-sqlite web for SharedArrayBuffer support.
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  const demoRole = req.url === "/__puremade-demo-admin" ? "ADMIN" :
    req.url === "/__puremade-demo-member" ? "MEMBER" : null;
  if (req.method === "GET" && demoRole) {
    const isLoopback = /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress ?? "");
    const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers.host ?? "");
    const isAndroidDemo = req.headers["x-puremade-demo-client"] === "android" &&
      req.headers.origin === undefined && req.headers["sec-fetch-site"] === undefined;
    const username = process.env[`PUREMADE_DEMO_${demoRole}_USERNAME`];
    const password = process.env[`PUREMADE_DEMO_${demoRole}_PASSWORD`];
    res.setHeader("Cache-Control", "no-store");
    if (process.env.NODE_ENV !== "development" || !isLoopback || !isLocalHost ||
      (req.headers["sec-fetch-site"] !== "same-origin" && !isAndroidDemo) || !username || !password) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ username, password }));
  }
  return middleware(req, res, next);
};

module.exports = withNativeWind(config, { input: "./global.css" });
