import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import type { PluginOption } from "vite";

export default defineConfig(async () => {
  const plugins: PluginOption[] = [
    tailwindcss(),
    tsConfigPaths({
      projects: ["./tsconfig.json"],
    }),
  ];

  if (!process.env.VITEST) {
    const { tanstackStart } = await import("@tanstack/react-start/plugin/vite");
    const { nitro } = await import("nitro/vite");
    plugins.push(
      tanstackStart({
        srcDirectory: "src",
      }),
    );
    plugins.push(
      nitro({
        preset: "bun",
      }),
    );
  }

  plugins.push(viteReact());

  return {
    server: {
      port: 3000,
    },
    plugins,
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      include: ["src/**/*.test.{ts,tsx}"],
      css: false,
    },
  };
});
