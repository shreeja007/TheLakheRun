// Sandbox-only config loader shim; original vite.config.ts uses CommonJS __dirname.
globalThis.__dirname = process.cwd();
