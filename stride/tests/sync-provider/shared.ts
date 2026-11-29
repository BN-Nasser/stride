// Re-exports the real shared package, but replaces useStrideCloudSync with the controllable stub.
export * from "../../packages/shared/src/index";
export { useStrideCloudSync } from "./stubs";
