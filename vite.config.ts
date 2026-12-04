import react from '@vitejs/plugin-react';
import { transform as esbuildTransform } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin, preprocessCSS, ResolvedConfig } from 'vite';

function inlineCriticalCssAndDeferMainCssPlugin(): Plugin {
  let resolvedConfig: ResolvedConfig | null = null;

  return {
    name: 'inline-critical-css-and-defer-main-css',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      resolvedConfig = config;
    },
    async transformIndexHtml(html) {
      if (!resolvedConfig) return html;

      const criticalPath = path.resolve(__dirname, 'src/styles/critical.css');
      const criticalSource = fs.readFileSync(criticalPath, 'utf-8');
      const preprocessed = await preprocessCSS(criticalSource, criticalPath, resolvedConfig);
      const minified = await esbuildTransform(preprocessed.code, {
        loader: 'css',
        minify: true,
      });

      const stylesheetLinkRegex =
        /<link\s+rel="stylesheet"\s+([^>]*href="\/assets\/[^"]+\.css"[^>]*)>/g;

      const transformedHtml = html.replace(stylesheetLinkRegex, (_match, attrs: string) => {
        const cleanAttrs = attrs.trim();
        return `<link rel="preload" as="style" ${cleanAttrs} />\n    <link rel="stylesheet" ${cleanAttrs} media="print" onload="this.media='all'" />\n    <noscript><link rel="stylesheet" ${cleanAttrs} /></noscript>`;
      });

      const criticalTag = `<style id="critical-css">${minified.code}</style>\n    `;
      if (transformedHtml.includes('<link rel="preload" as="style"')) {
        return transformedHtml.replace('<link rel="preload" as="style"', `${criticalTag}<link rel="preload" as="style"`);
      }

      return transformedHtml.replace('</head>', `  ${criticalTag}</head>`);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), inlineCriticalCssAndDeferMainCssPlugin()],
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      minify: 'esbuild' as const,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom'],
            'vendor-icons': ['lucide-react'],
            'vendor-motion': ['motion'],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      proxy: {
        '/api': {
          target: `http://localhost:${process.env.PORT || 3000}`,
          changeOrigin: true,
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
