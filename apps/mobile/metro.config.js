// Monorepo: çalışma alanı paketlerini (@helal/*) çözümle ve izle.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

config.watchFolders = [...(config.watchFolders ?? []), monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];
config.resolver.sourceExts = Array.from(new Set([...config.resolver.sourceExts, "json", "ts", "tsx"]));
config.resolver.unstable_enablePackageExports = true;

module.exports = config;
