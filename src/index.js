/**
 * Netflix Clone - Cloudflare Workers Entry Point
 * Serves static files and handles API requests
 */

const STATIC_FILES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/style.css': 'style.css',
  '/script.js': 'script.js',
  '/screenshot-protection.js': 'screenshot-protection.js',
  '/data.json': 'data.json',
};

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Get the static file or default to index.html
    let filePath = STATIC_FILES[pathname] || 'index.html';

    // Determine MIME type
    const ext = filePath.substring(filePath.lastIndexOf('.'));
    const mimeType = MIME_TYPES[ext] || 'text/plain';

    try {
      // Read file from __STATIC_CONTENT_MANIFEST__ (Cloudflare automatically creates this)
      const asset = ASSET_MANIFEST[filePath];
      if (!asset) {
        return new Response('404 - Not Found', { status: 404 });
      }

      // Fetch the static asset
      const response = await env.ASSETS.fetch(new Request(new URL(asset, request.url), request));
      
      // Clone response and set correct MIME type
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: {
          ...Object.fromEntries(response.headers),
          'Content-Type': mimeType,
          'Cache-Control': 'public, max-age=3600',
          'Access-Control-Allow-Origin': '*',
        },
      });
    } catch (error) {
      console.error('Error serving file:', error);
      return new Response('500 - Internal Server Error', { status: 500 });
    }
  },
};

// Asset manifest - populated by Cloudflare Workers build
const ASSET_MANIFEST = {};
