import { defineConfig } from 'vite';

// caminhos relativos: o mesmo build abre em qualquer pasta (o GitHub Pages serve em /the-pigms/)
// o modo "previa" junta tudo num index.html só (a prévia publicada como página), com as fontes e o script dentro dele
export default defineConfig(({ mode }) => ({
  base: './',
  build: mode === 'previa'
    ? { target: 'es2022', outDir: 'dist-previa', assetsInlineLimit: 100_000_000, cssCodeSplit: false, modulePreload: false, rollupOptions: { output: { inlineDynamicImports: true } } }
    : { target: 'es2022', sourcemap: true, chunkSizeWarningLimit: 1500 },
}));
