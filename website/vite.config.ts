import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/**
 * Makes every visit show the latest deploy. GitHub Pages sends its own cache header for the page
 * (about ten minutes) that a site cannot change, so a visitor can be handed an older page. Each
 * build is stamped with an id, written into the page and into version.json. On load the page asks
 * for version.json without the cache; when the id there is newer it reloads itself once on a new
 * address (?fresh=<id>), which no cache holds. The no-cache meta tags are only a hint: browsers
 * mostly ignore them, the check is what does the work.
 */
function freshOnVisit(): Plugin {
  const build = Date.now().toString(36);
  let base = '/';
  const check = (url: string) => `(function () {
  var build = ${JSON.stringify(build)};
  var url = ${JSON.stringify(url)};
  try {
    var params = new URLSearchParams(location.search);
    if (params.get("fresh") === build) {
      params.delete("fresh");
      var rest = params.toString();
      history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
    }
    fetch(url + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (latest) {
        if (!latest || !latest.build || latest.build === build) return;
        var next = new URL(location.href);
        if (next.searchParams.get("fresh") === latest.build) return;
        next.searchParams.set("fresh", latest.build);
        location.replace(next.href);
      })
      .catch(function () {});
  } catch (error) {}
})();`;
  return {
    name: 'fresh-on-visit',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    generateBundle() {
      this.emitFile({type: 'asset', fileName: 'version.json', source: JSON.stringify({build})});
    },
    transformIndexHtml() {
      const script = check(`${base}version.json`);
      return [
        {tag: 'meta', attrs: {'http-equiv': 'Cache-Control', content: 'no-cache, no-store, must-revalidate'}, injectTo: 'head-prepend'},
        {tag: 'meta', attrs: {'http-equiv': 'Pragma', content: 'no-cache'}, injectTo: 'head-prepend'},
        {tag: 'meta', attrs: {'http-equiv': 'Expires', content: '0'}, injectTo: 'head-prepend'},
        {tag: 'script', children: script, injectTo: 'head-prepend'},
      ];
    },
  };
}

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || '/',
    plugins: [
      react(),
      tailwindcss(),
      freshOnVisit(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
