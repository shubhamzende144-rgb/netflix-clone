# Cloudflare Workers Deployment Guide

## Prerequisites

1. Cloudflare Account: https://dash.cloudflare.com
2. Node.js & npm installed
3. Wrangler CLI installed: `npm install -g wrangler`

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Authenticate with Cloudflare

```bash
wrangler login
```

This will open a browser window to authenticate your Cloudflare account.

## Step 3: Update wrangler.toml

Edit `wrangler.toml` and update:
- `zone_id` - Your Cloudflare Zone ID (found in Cloudflare Dashboard)
- `route` - Your Workers route (e.g., `netflix-clone.shubhamzende144.workers.dev/*`)

To find your Zone ID:
1. Go to Cloudflare Dashboard
2. Select your domain
3. Copy Zone ID from the right sidebar

## Step 4: Deploy to Cloudflare

```bash
wrangler deploy
```

Or deploy to production environment:

```bash
wrangler deploy --env production
```

## Step 5: Add Domain to Firebase (IMPORTANT!)

Before users can sign in with Google:

1. Go to Firebase Console: https://console.firebase.google.com
2. Select `netflix-clone-2ea1e` project
3. Navigate to **Authentication** → **Sign-in method**
4. Scroll to **"Authorized domains"**
5. Click **"Add domain"** and add:
   - `netflix-clone.shubhamzende144.workers.dev`
6. Save

## Step 6: Test Your Deployment

1. Visit: `https://netflix-clone.shubhamzende144.workers.dev`
2. Click "Sign In with Google"
3. Complete authentication
4. Browse movies and enjoy!

## Development

To run locally with Wrangler:

```bash
wrangler dev
```

This will serve your app at `http://localhost:8787`

## Troubleshooting

### "401 - Not Found" Error
- Ensure all static files are in the root directory
- Check that `wrangler.toml` is configured correctly
- Rebuild and redeploy

### Firebase Sign-In Not Working
- Make sure your domain is added to Firebase Authorized domains
- Clear browser cache and try again
- Check browser console for specific error messages

### CORS Issues
- Headers are automatically set in `src/index.js`
- Firebase API calls should work without additional CORS configuration

## File Structure for Deployment

```
netflix-clone-personal/
├── index.html
├── script.js
├── style.css
├── screenshot-protection.js
├── data.json
├── wrangler.toml
├── package.json
├── src/
│   └── index.js
└── README.md
```

## Commands Reference

| Command | Description |
|---------|-------------|
| `npm install` | Install dependencies |
| `wrangler login` | Authenticate with Cloudflare |
| `wrangler dev` | Run locally (http://localhost:8787) |
| `wrangler deploy` | Deploy to Cloudflare Workers |
| `wrangler publish` | Alternative deploy command |
| `wrangler whoami` | Check authentication status |

## Environment Variables (if needed)

Add to `wrangler.toml`:

```toml
[env.production]
vars = { ENVIRONMENT = "production" }
```

Access in code via `env.ENVIRONMENT`

## Support

For issues:
1. Check Cloudflare Workers documentation: https://developers.cloudflare.com/workers/
2. Firebase authentication help: https://firebase.google.com/docs/auth
3. Check browser console (F12) for errors

---

**Status**: ✅ Ready to deploy
**Current Route**: netflix-clone.shubhamzende144.workers.dev
**Project**: netflix-clone-2ea1e
