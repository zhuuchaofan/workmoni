import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

function stripExternalManifestForSingleFile() {
  return {
    name: 'strip-external-manifest-singlefile',
    transformIndexHtml(html: string) {
      return html.replace(/<link\s+rel="manifest"[^>]*>/gi, '');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), stripExternalManifestForSingleFile(), viteSingleFile()],
  build: {
    outDir: 'dist-single',
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
