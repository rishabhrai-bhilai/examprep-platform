# Launching Pareekshaa: Render now, AWS later

The app is one Node service. `node server/server.js` serves the API, the student
site (`dist/`) and, on a second domain, the admin site (`dist-admin/`). All user
data (accounts, attempts, bookmarks, discussions) lives in **MongoDB Atlas**, so
the server itself keeps nothing on disk. That is what makes moving from Render to
AWS simple: you move the compute and point it at the same database.

| | Render (launch) | AWS App Runner (scale) |
|---|---|---|
| Effort | ~1 hour | ~half a day |
| Cost for ~500 users | Starter $7/mo (+ Atlas) | roughly $25–60/mo (+ Atlas) |
| Files used | `render.yaml` | `Dockerfile` |

---

## 0. Services you need for either host

Do these once; both hosts use the same values.

1. **MongoDB Atlas** (database)
   - Create a project and a cluster. M0 (free) is fine to launch; move to M10 when
     you need backups and more than ~500 MB.
   - Provider **AWS**, region **Mumbai (ap-south-1)**. This keeps it close to users and to AWS later.
   - Database Access → add a user with a long random password.
   - Network Access → add `0.0.0.0/0` (Render and App Runner have no fixed outbound
     IP by default; the password protects the database). See step B7 to lock this down later.
   - Connect → Drivers → copy the `mongodb+srv://…` string; this is `MONGODB_URI`.
2. **JWT secret**: `openssl rand -hex 32` → `JWT_SECRET` (the Render Blueprint can generate one).
3. **Google sign-in**: Google Cloud Console → APIs & Services → Credentials →
   Create OAuth client ID → *Web application*.
   - Under *Authorized JavaScript origins*, add every URL users will open:
     `https://yourdomain.com`, `https://www.yourdomain.com` and the Render/App Runner default URL.
   - Copy the client ID → `GOOGLE_CLIENT_ID`.
4. **Email (sign-up codes, password resets)**: create a Brevo account, verify your
   sending domain (add the DNS records it gives you), create an API key.
   - `BREVO_API_KEY`
   - `MAIL_FROM` = `Pareekshaa <no-reply@yourdomain.com>`
5. **Bot check**: Cloudflare dashboard → Turnstile → Add site (your domains).
   Copy `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
6. **Ask AI**: Google AI Studio → API key → `GEMINI_API_KEY`.
7. **Admins**: `ADMIN_EMAILS` = comma-separated emails allowed into the admin app.

### Environment variables

| Variable | Required | Example / notes |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `JWT_SECRET` | yes | 32+ random characters. Keep it the same across hosts, or everyone is logged out. |
| `MONGODB_URI` | yes | from Atlas |
| `MONGODB_DB` | no | `examprep` (default) |
| `APP_URL` | yes | `https://yourdomain.com`, used in emails and CORS |
| `CORS_ORIGIN` | yes | `https://yourdomain.com` |
| `ADMIN_HOST` | for admin site | `admin.yourdomain.com` (host name only) |
| `ADMIN_APP_URL` | for admin site | `https://admin.yourdomain.com` |
| `ADMIN_EMAILS` | yes | `you@example.com` |
| `GOOGLE_CLIENT_ID` | recommended | without it Google sign-in is hidden |
| `BREVO_API_KEY`, `MAIL_FROM` | recommended | without them sign-up codes can't be emailed |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | recommended | without them the bot check is off |
| `GEMINI_API_KEY` | optional | turns on Ask AI |
| `PORT` | no | set by the host (5000 in the Docker image) |

The server refuses to start in production without `JWT_SECRET` or `MONGODB_URI`.
It prints `[config] WARNING:` lines in the logs for anything optional that is missing.

---

## A. Launch on Render

1. Merge the release branch into `main` on GitHub.
2. Render dashboard → **New → Blueprint** → pick the repository. Render reads
   `render.yaml`: Node 22, region Singapore, Starter plan, health check
   `/api/health`, and these commands:
   - Build: `npm ci && npm ci --omit=dev --prefix server && npm run build`
   - Start: `npm start`

   (Without the Blueprint, use New → Web Service with the same settings.)
3. Fill in the secrets it asks for (section 0). Create the service; the first
   build takes a few minutes.
4. Open `https://<service>.onrender.com/api/health`. It should return `"status":"OK"`
   with `"backend":"mongodb"`. Check the Logs tab for `[config] WARNING` lines.
5. **Custom domain**: Settings → Custom Domains → add `yourdomain.com`,
   `www.yourdomain.com` and `admin.yourdomain.com`. At your registrar, add the
   records Render shows (CNAME to `<service>.onrender.com`; for the bare domain an
   ALIAS/ANAME or the A record Render gives). HTTPS certificates are issued automatically.
6. Set `APP_URL`, `CORS_ORIGIN`, `ADMIN_HOST` and `ADMIN_APP_URL` to the real
   domains and save. The service redeploys.
7. Add the real domains to the Google OAuth origins and the Turnstile site.
8. **Smoke test**:
   - Sign up with email (the code arrives), then sign in with Google.
   - Pick each branch and open PYQ practice.
   - Start and submit a mock test; check that Analytics shows it.
   - Post and upvote a solution, then sign in to `admin.yourdomain.com`.

Every push to `main` redeploys automatically. Question files are loaded at start-up,
so new questions appear after the deploy finishes.

If memory is tight (Render shows memory warnings; the server uses ~300 MB), move to
the Standard plan.

---

## B. Move to AWS (App Runner + ECR)

App Runner runs the `Dockerfile` with managed HTTPS, health checks, auto-scaling
and zero-downtime deploys, with no servers to patch. Use region **ap-south-1 (Mumbai)**.

### B1. One-time AWS setup
1. Create an AWS account. Turn on MFA for the root user, then create an IAM user
   (or IAM Identity Center user) with admin access for yourself.
2. Billing → Budgets → create a monthly budget (e.g. $50) with email alerts.
3. On your computer, install Docker and the AWS CLI, then run
   `aws configure` (region `ap-south-1`).

### B2. Build and push the image to ECR
```bash
AWS_REGION=ap-south-1
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
REPO=$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com/examprep

aws ecr create-repository --repository-name examprep --region $AWS_REGION
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com

docker build --platform linux/amd64 -t examprep .
docker tag examprep:latest $REPO:latest
docker push $REPO:latest
```
Optional local test first:
`docker run -p 5000:5000 --env-file .env.production examprep`, then open http://localhost:5000.

### B3. Store secrets
Secrets Manager → Store a new secret → *Other type of secret* → **Plaintext**. Create
one secret per value:
- `examprep/JWT_SECRET`: use the **same** value as on Render, so nobody is logged out
- `examprep/MONGODB_URI`
- `examprep/BREVO_API_KEY`
- `examprep/TURNSTILE_SECRET_KEY`
- `examprep/GEMINI_API_KEY`

### B4. Create the App Runner service
App Runner → Create service:
1. Source: **Container registry → Amazon ECR** → `examprep:latest`.
   Deployment trigger: **Automatic**, so every push of `:latest` redeploys.
   Let it create the ECR access role.
2. Service settings:
   - Port **5000**; CPU **1 vCPU**; memory **2 GB**.
   - Environment variables: the plain ones from section 0 (`NODE_ENV`, `APP_URL`,
     `CORS_ORIGIN`, `ADMIN_*`, `GOOGLE_CLIENT_ID`, `MAIL_FROM`, `TURNSTILE_SITE_KEY`, `MONGODB_DB`).
   - Add each secret as an environment variable of type *Secrets Manager*, with the
     variable name (e.g. `MONGODB_URI`) and that secret's ARN. Give the service's
     instance role `secretsmanager:GetSecretValue` on `examprep/*`.
3. Health check: **HTTP**, path `/api/health`.
4. Auto scaling: min 1, max 3, concurrency 100.
5. Create. When it shows *Running*, open the default `https://….awsapprunner.com/api/health`.

### B5. Test before switching
Add the App Runner URL to the Google OAuth origins, then run the smoke test from
step A8 against it. It uses the same Atlas database, so you see your real data.

### B6. Switch the domain
1. A day before, lower the TTL of your DNS records to 300 seconds.
2. App Runner → Custom domains → *Link domain* for `yourdomain.com`, `www` and
   `admin`. Add the certificate-validation CNAMEs it shows. If your DNS is in
   Route 53, App Runner can add the records for you.
3. Point the domain records at App Runner (the target it shows), replacing the Render records.
4. Watch the App Runner logs (CloudWatch) and test again. Keep Render running for
   a day as a fallback; then suspend and delete it.

### B7. Optional hardening
- **Fixed IP for Atlas**: give App Runner a VPC connector into private subnets
  with a NAT gateway and Elastic IP (about $35/month extra). Allow only that IP in
  Atlas, and remove `0.0.0.0/0`.
- **Backups**: Atlas M10+ has continuous backups; turn them on before exams season.
- **Alarms**: CloudWatch alarms on 5xx count and on latency for the App Runner service.
- **CI/CD**: a GitHub Actions workflow that runs `npm test`, builds the image and
  pushes to ECR on every merge to `main` (App Runner then deploys it). Use GitHub's
  OIDC role for AWS instead of stored access keys.

### Cheaper alternative: one EC2 instance
For the lowest bill, run the same image on a `t4g.small` or `t3.small` (about $12–15/month):
1. Install Docker.
2. `docker run -d --restart=always --env-file /etc/examprep.env -p 5000:5000 <image>`.
3. Put Caddy in front for automatic HTTPS: `yourdomain.com { reverse_proxy localhost:5000 }`.

You then handle OS updates, restarts and scaling yourself, which App Runner otherwise does for you.

---

## Checklist after any move
- [ ] `/api/health` returns OK with `backend: mongodb`
- [ ] No `[config] WARNING` lines you didn't expect in the logs
- [ ] Email sign-up code arrives; Google sign-in works on every domain
- [ ] A mock test can be started, submitted and seen in Analytics
- [ ] Admin site loads on `admin.` and only `ADMIN_EMAILS` can enter
- [ ] Budget alert set; Atlas backups on
