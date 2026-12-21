# Publishing on hazylua.dev

hazylua.dev is one gateway in front of many repositories. The gateway serves the domain's root page and forwards each `/<repository>/` path, unchanged, to that repository's own deployment. A repository builds plain static files and deploys them from CI; it never answers on the domain directly. This holds on any host: a gateway Worker today, a reverse proxy on a server later.

## Each repository

- **Path:** `hazylua.dev/<repository>/`. A repository named `notes` serves `hazylua.dev/notes/` and everything below it, and nothing outside it. Only the gateway serves the root, and no repository serves another's path.
- **Deployment name:** `hazylua-<repository>`, so `hazylua-notes`, for whatever the host calls a deployment (a Worker, a site, a service, a folder on a server). The gateway finds it by that name.
- **Paths below the root follow the repository's folders.** A tool in `tools/converter/` is served at `/<repository>/tools/converter/`. `/<repository>/` is a plain index page linking what the repository publishes, and each published folder with more than one entry gets the same kind of index.
- **Build output mirrors the domain.** The build writes to `dist/`, whose root is the domain's root, so every file lands under `dist/<repository>/`. Pages use relative links, so they work at any path and on any address.
- **The build is host-agnostic.** It needs only the language's runtime and produces files any web server can serve. Keep the host's config and deploy command in `tools/<host>/` next to the build, so moving hosts means a new folder and a new deploy step, not a new build.
- **Deploy from CI on every push to the default branch:** install, build, then one deploy step that uploads `dist/`. Credentials come from the CI's secrets, never from the repository.
- **No routes or addresses of its own.** The gateway owns the domain and the fallback address. A deployment that also answers on its own route or address serves a second copy that drifts from the gateway's.
- **Renaming a deployment means changing the gateway's path map too.** Check whether the host moves the old deployment's routes and addresses to the new name; where it doesn't, say which old deployment the owner must delete by hand.

## The gateway

- **One path map in one file:** each entry is a repository name, which is also its path, and the deployment that serves it. Adding a repository to the site is one line there, after its deployment exists. Keep the file free of host-specific fields, so a different host can read the same map.
- **Forward the request unchanged,** with its full path, so `/notes/a/b` reaches the repository's deployment as `/notes/a/b`. Anything the map doesn't name is the gateway's own: the root page or a 404.
- **A fallback address.** Where the host offers its own address beside the domain, turn it on for the gateway and serve the same paths there, for networks that block a young domain.

## On Cloudflare

- Each repository's deployment is a Worker named `hazylua-<repository>` that serves static assets, with no code unless a page needs a server. Its config is `tools/cloudflare/wrangler.jsonc`, with `workers_dev` and `preview_urls` off and no `routes`.
- The gateway is a Worker with the route `hazylua.dev/*` and `workers_dev` on. It reaches each repository Worker through a service binding to its name, and sets `run_worker_first` so its own static files never shadow a repository's path. A service binding to a Worker that doesn't exist fails the gateway's deploy, so deploy a new repository's Worker before adding it to the path map.
- Set `html_handling: "auto-trailing-slash"` so `/x/` serves `x/index.html` and `/x` redirects to `/x/`.
- Deploy with `npx wrangler deploy` in `tools/cloudflare/`, after the build, with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set from CI secrets. The token needs Workers Scripts: Edit on the account, and Workers Routes: Edit on the `hazylua.dev` zone for the gateway's route.
- Don't also connect a Worker to Workers Builds: two deploy paths for one Worker race each other.
- Renaming: rename the Worker in the dashboard and update the gateway's binding in the same change, or deploy the new name, update the binding, then delete the old Worker.
- Test locally by running the gateway and the repository Workers in one session: `npx wrangler dev -c <gateway>/wrangler.json -c <repository>/wrangler.jsonc`. The first config is the one served; the others answer its service bindings.

A static-only Worker for a repository named `notes`, in `tools/cloudflare/wrangler.jsonc`:

```jsonc
{
  "name": "hazylua-notes",
  "compatibility_date": "2026-11-20",
  "workers_dev": false,
  "preview_urls": false,
  "assets": { "directory": "dist", "html_handling": "auto-trailing-slash" }
}
```

The gateway's code, given a path map such as `{ "notes": "hazylua-notes" }` and one service binding per entry, named `REPO_<REPOSITORY>`:

```js
import routes from "./routes.json";

export default {
  async fetch(request, env) {
    const repository = new URL(request.url).pathname.split("/")[1];
    if (Object.hasOwn(routes, repository)) {
      return env[`REPO_${repository.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`].fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
```
