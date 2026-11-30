const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// Enable pnpm symlink support
config.resolver.unstable_enableSymlinks = true;

// Force ALL react imports to resolve to the exact same physical file
// This prevents the "Cannot read property 'useRef' of null" crash
// caused by duplicate React copies in a pnpm monorepo
const resolvedReact = require.resolve("react", { paths: [projectRoot] });
const resolvedRN = require.resolve("react-native", { paths: [projectRoot] });
const resolvedExpoRouterEntry = require.resolve("expo-router/entry", { paths: [projectRoot] });

const lucideRoot = path.resolve(path.dirname(require.resolve("lucide-react-native", { paths: [projectRoot] })), "../..");

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Per-icon deep imports used by lib/lucideRegistry.ts (not listed in the package "exports").
  if (moduleName.startsWith("lucide-react-native/dist/esm/icons/")) {
    return { type: "sourceFile", filePath: path.join(lucideRoot, moduleName.slice("lucide-react-native/".length)) };
  }
  if (moduleName === "expo-router/entry" || moduleName.includes("expo-router/entry")) {
    return { type: "sourceFile", filePath: resolvedExpoRouterEntry };
  }
  if (moduleName === "react") {
    return { type: "sourceFile", filePath: resolvedReact };
  }
  if (moduleName === "react/jsx-runtime") {
    return {
      type: "sourceFile",
      filePath: require.resolve("react/jsx-runtime", { paths: [projectRoot] }),
    };
  }
  if (moduleName === "react/jsx-dev-runtime") {
    return {
      type: "sourceFile",
      filePath: require.resolve("react/jsx-dev-runtime", { paths: [projectRoot] }),
    };
  }
  if (moduleName === "react-native") {
    return { type: "sourceFile", filePath: resolvedRN };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;

