/// <reference types="node" />
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** ビルドで名前が決まる JS/CSS を sw.js に書き込み、初回訪問の直後からオフラインで開けるようにする */
function precacheBuildAssets(): Plugin {
  let outDir = 'dist';
  return {
    name: 'precache-build-assets',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const assets = readdirSync(resolve(outDir, 'assets')).sort().map((f) => `./assets/${f}`);
      const file = resolve(outDir, 'sw.js');
      const hash = createHash('sha256').update(assets.join()).digest('hex').slice(0, 8);
      const source = readFileSync(file, 'utf8');
      const next = source
        .replace("const BUILD_ID = 'dev';", `const BUILD_ID = '${hash}';`)
        .replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify(assets)};`);
      if (!next.includes(hash) || !next.includes(assets[0]!)) {
        throw new Error('sw.js にビルド結果を書き込めませんでした');
      }
      writeFileSync(file, next);
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/todai-math-drill/' : '/',
  plugins: [react(), tailwindcss(), precacheBuildAssets()],
}));
