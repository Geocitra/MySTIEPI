# VPS deployment: STIEPI

This deployment uses the existing shared Nginx/Certbot proxy on the VPS. The production Compose file does **not** bind ports 80 or 443 and does not publish PostgreSQL. Do not use the development `docker-compose.yml` on the VPS.

## Before starting

- DNS `A` record `stiepi.geocitra.com` must resolve to `202.10.45.157`.
- The VPS already runs Ubuntu, Docker, and a shared Nginx container named `edaily-nginx`.
- Check the shared proxy's Docker network before deploying. `e-daily-report_default` is only an example; set the actual network name in `.env.production`.
- The pasted server transcript contained a production credential. Rotate the exposed credential before deployment and do not reuse it.
- Do not run `npm run db:seed` against production. The seed includes shared-password demo accounts and demo profile data. Production account bootstrap and approved content need to be handled separately.

## 1. Push the reviewed changes from Windows Command Prompt

Open **Command Prompt** and inspect all modified and untracked files first:

```cmd
cd /d "D:\aplikasi\LITERA X UT"
git status --short
```

Stage all reviewed repository changes (ensure `.env`, `.env.production`, or local scratch artifacts are never staged):

```cmd
git add -A
git status --short
git diff --cached --check
git diff --cached --stat
git commit -m "chore(release): sync UT parity, Flipbook DRM, and VPS cutover readiness"
git push origin main
```

Confirm the commit was pushed cleanly:

```cmd
git status --short --branch
git log -1 --oneline
```

## 2. Clone or update the project on the VPS

From Command Prompt:

```cmd
ssh geocitra@202.10.45.157
```

On the VPS, clone into a new directory (do not reuse the existing shared-proxy directory):

```bash
mkdir -p ~/mystiepi
cd ~/mystiepi
git clone --branch main https://github.com/Geocitra/MySTIEPI.git .
```

For later releases:

```bash
cd ~/mystiepi
git pull --ff-only origin main
```

Check that DNS is pointing to this VPS and that the required ports are already served by the shared proxy:

```bash
getent ahostsv4 stiepi.geocitra.com
sudo ufw status
docker ps --filter name=edaily-nginx
docker inspect edaily-nginx --format '{{range $name, $network := .NetworkSettings.Networks}}{{println $name}}{{end}}'
```

If UFW is active, make sure inbound TCP 80 and 443 are allowed. Do not start another container that binds those ports.

## 3. Create production secrets and environment

Generate three different random hex values on the VPS. Keep them private:

```bash
openssl rand -hex 32
openssl rand -hex 48
openssl rand -hex 48
```

Copy the template, then edit it:

```bash
cd ~/mystiepi
cp deploy/env.production.example .env.production
chmod 600 .env.production
nano .env.production
```

Set `POSTGRES_PASSWORD` to the first generated value and use that same value in the password position of `DATABASE_URL`. Set the two JWT secrets to the other two values. Set `PUBLIC_PROXY_NETWORK` to the network printed by `docker inspect edaily-nginx`. Keep `PUBLIC_ORIGIN=https://stiepi.geocitra.com` and `VITE_API_URL=/api/v1`.

For a controlled client-test environment, set `VITE_SHOW_STUDENT_DEMO_LOGIN=true` to show the student demo sign-in buttons on the login page. The matching demo accounts must exist in that environment's API database. This flag is embedded into the web build, so rebuild the web image after changing it. Keep it `false` on public production and do not seed shared-password demo accounts into production.

Never paste `.env.production`, generated secrets, or `docker compose config` output into chat, Git, or a ticket.

## 4. Build and start the application

Run these commands from the repository root on the VPS:

```bash
cd ~/mystiepi
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml config --quiet
docker compose --parallel 1 --env-file .env.production -f deploy/docker-compose.prod.yml build
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml up -d
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml ps
```

The Compose stack starts PostgreSQL privately, applies Prisma migrations, then starts the API, worker, and web container. User uploads are kept in a named volume. The frontend image copies Vite's complete `apps/web/dist` output, including files from `apps/web/public` such as images, video, and the favicon. The 36 digital-library PDFs in `apps/web/public/library` are included in the web image and add about 143 MiB; add future PDFs there and update `apps/web/src/data/digitalLibrary.ts`. The web Nginx serves SPA routes and forwards `/api/v1` and `/socket.io` to the API.

Check logs and internal health:

```bash
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml logs --tail=100 migrate api worker web
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml exec web wget -qO- http://127.0.0.1/healthz
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml exec api node -e "fetch('http://127.0.0.1:5000/health').then(async r => { console.log(r.status, await r.text()); process.exit(r.ok ? 0 : 1) }).catch(e => { console.error(e); process.exit(1) })"
```

Do not seed demo users into production. The current seed assigns a shared demo password; production provisioning must use unique credentials.

## 5. Add the site to the existing shared Nginx proxy

The shared Nginx already owns ports 80 and 443. First verify the `mystiepi-web` alias is reachable from that network after step 4:

```bash
docker exec edaily-nginx wget -qO- http://mystiepi-web/healthz
```

Copy the temporary HTTP-only vhost into the existing proxy project:

```bash
cd ~/e-daily-report
if [ -e docker/nginx/stiepi.geocitra.com.conf ]; then
  echo "Vhost already exists; inspect it before changing anything." >&2
  exit 1
fi
cp ~/mystiepi/deploy/nginx/stiepi.geocitra.com.http.conf docker/nginx/stiepi.geocitra.com.conf
nano docker-compose.yml
```

Add this read-only bind mount under the existing `nginx` service's `volumes` list. Do not replace or edit other vhosts:

```yaml
- ./docker/nginx/stiepi.geocitra.com.conf:/etc/nginx/conf.d/stiepi.geocitra.com.conf:ro
```

Recreate only the shared proxy service to add the new mount; this can briefly affect the other sites on that proxy, so do it during a maintenance window:

```bash
docker compose up -d --no-deps nginx
docker exec edaily-nginx nginx -t
docker exec edaily-nginx nginx -s reload
curl -I http://stiepi.geocitra.com
```

The HTTP response should reach the new site before requesting a certificate.

## 6. Issue and enable SSL

Confirm public DNS resolution and HTTP reachability first. Then request a Let's Encrypt certificate using the existing Certbot service and its existing persistent certificate/webroot volumes:

```bash
cd ~/e-daily-report
docker compose run --rm certbot certonly --webroot -w /var/www/certbot -d stiepi.geocitra.com --email YOUR_REAL_EMAIL --agree-tos --no-eff-email
```

After Certbot succeeds, replace the mounted vhost with the HTTPS configuration:

```bash
cp ~/mystiepi/deploy/nginx/stiepi.geocitra.com.https.conf docker/nginx/stiepi.geocitra.com.conf
docker exec edaily-nginx nginx -t
docker exec edaily-nginx nginx -s reload
curl -I https://stiepi.geocitra.com
curl -I http://stiepi.geocitra.com
```

The first request should return the site over HTTPS; the second should redirect to HTTPS. The HTTPS vhost enables TLS 1.2/1.3 and HSTS for this hostname.

Schedule renewal on the VPS:

```bash
sudo crontab -e
```

Add one line, replacing the home path if the VPS user's home differs:

```cron
15 3 * * * cd /home/geocitra/e-daily-report && docker compose run --rm certbot renew --webroot -w /var/www/certbot --quiet && docker exec edaily-nginx nginx -s reload
```

Test renewal without changing certificates:

```bash
cd ~/e-daily-report
docker compose run --rm certbot renew --dry-run
```

## 7. Verify static assets, Flipbook worker MIME, and API delivery

From the VPS:

```bash
curl -I https://stiepi.geocitra.com/
curl -I https://stiepi.geocitra.com/images/real/stiepi-logo.jpg
curl -I https://stiepi.geocitra.com/images/padang/pantai-padang-hero.jpg
curl -s -o /dev/null -w "API auth route HTTP %{http_code}\n" https://stiepi.geocitra.com/api/v1/auth/me
curl -s -o /dev/null -w "Library catalog HTTP %{http_code}\n" https://stiepi.geocitra.com/api/v1/public-docs/library
```

Verify the PDF.js ES module worker is served with `Content-Type: application/javascript` (configured in `deploy/nginx/web.conf` so Flipbook Reader loads cleanly under `X-Content-Type-Options: nosniff`):

```bash
WORKER_PATH=$(curl -s https://stiepi.geocitra.com/ | grep -oE '/assets/pdf\.worker[^"]+\.mjs' | head -n 1)
if [ -n "$WORKER_PATH" ]; then curl -sI "https://stiepi.geocitra.com${WORKER_PATH}" | grep -i content-type; fi
```

The unauthenticated `/api/v1/auth/me` request should return HTTP 401; `/api/v1/public-docs/library` should return HTTP 200; and static assets should return HTTP 200 with their expected content types. Also open the site in a browser and inspect the Network panel for failed `/images/`, `/video/`, `/assets/`, `/api/v1/`, or `/socket.io/` requests.

## 8. Subsequent deployments & pre-cutover backup

From Windows Command Prompt:

```cmd
cd /d "D:\aplikasi\LITERA X UT"
git status --short
git diff --cached --check
git commit -m "Describe the deployment change"
git push origin main
ssh geocitra@202.10.45.157
```

On the VPS (adjust directory if cloned to `~/mystiepi/MySTIEPI`), take a database and upload-volume backup before pulling and applying migrations:

```bash
cd ~/mystiepi/MySTIEPI
mkdir -p ~/backups/mystiepi
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml exec -T db pg_dump -U mystiepi mystiepi_prod > ~/backups/mystiepi/db_$(date +%F_%H%M).sql
git pull --ff-only origin main
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml up -d --build
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml ps
docker compose --env-file .env.production -f deploy/docker-compose.prod.yml logs --tail=50 migrate api
```

Confirm `migrate` logs show all migrations applied (including `20261214133800_add_library_annotations`) and `api`, `worker`, and `web` are healthy before considering a release complete. Back up PostgreSQL and the `api_storage` volume before schema changes or data maintenance.
