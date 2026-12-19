# Source remediation history

## 2026-12-20 — Original Compose build verified (02:11 ICT)
- Changed: recorded local verification of b1de04b. No source, Dockerfile, TLS, volume or deployment configuration changes.
- Verified: the first retry of `docker compose up --build -d` passed dependency:go-offline but hit DNS and routing errors fetching Surefire and JUnit. Ran `docker compose build` separately for commentservice, postservice, userauthservice and api-gateway-server, then `docker compose up --build -d` succeeded using the original Dockerfiles and cached build layers.
- Verified: Compose retained the previous frontend container, so ran `docker compose up -d --no-build --no-deps --force-recreate --wait blog-client`. Compared `docker inspect` container Image against `docker image inspect` Id for all five app services. All matched. `docker compose ps` showed six healthy containers. `BLOG_URL=http://localhost:3000 bash scripts/smoke-test.sh` passed before and after frontend recreation, including JWT rejection, ownership and test content cleanup.
- Pending: none for local Compose acceptance.

## 2026-12-20 — Local journal acceptance on dev
- Changed: completed the existing journal, article lookup and seed work. Synchronized account changes across tabs and grouped logout with navigation so leaving a protected article returns to the guest cover.
- Verified: `PYTHON=python bash scripts/verify.sh` (Python 3.15, JDK 17, Node 22.24) passed policy, four independent Maven builds with integration tests, React tests and Vite build. `node scripts/demo-data.test.mjs` passed 5 tests.
- Local build: `docker compose up --build -d` failed during dependency:go-offline (Google Maven mirror TLS handshake). Used `docker compose build blog-client` and, per Java module, piped its Dockerfile with only the JDK build stage replaced by FROM scratch AS build and COPY *-SNAPSHOT.jar /workspace/app.jar into `docker build -t "blogapp-$s" -f - "$s/target"`. Kept the checked-in JRE stage and checksum-pinned agent. `docker compose up --no-build -d --wait --wait-timeout 420` passed. Rebuilt the logout fix with `docker compose up -d --build --no-deps --wait blog-client`. All six services healthy.
- Verified: `BLOG_URL=http://localhost:3000 bash scripts/smoke-test.sh` passed including 401, 403 and 404. Two runs of `node scripts/seed-local.mjs` created 5/15/8 then 0/0/0 accounts/posts/comments. Temporary Edge checks (`node .cache/check.cjs`, `node .cache/extra.cjs`) passed at 1366, 768 and 375 px for guest/list/article layouts, with registration, login, reload, protected redirect, publishing, comments, owner controls, keyboard focus, filtering and simulated 500/401 recovery. Removed QA posts and comments. Test accounts remain local.
- Pending: standard Docker build through the configured Maven mirror remains unverified. No deployment or schema change.

## 2026-12-20 — Seed recovery tests
- Changed: simulated lost responses after successful signup, article creation and comment creation. Added a conflict case for locally edited articles.
- Verified: `node scripts/demo-data.test.mjs` passed all five in-memory tests. `docker compose config --quiet` and `git diff --check` passed.
- Pending: live checks and dev push remain blocked. `git fetch origin` could not write FETCH_HEAD, GitHub and npm DNS failed, `docker info` was denied and Git Bash could not start.

## 2026-12-20 — Engineering journal and local fixtures
- Changed: React guest cover, author filter, protected article URLs, drafts and inline discussion. Added authenticated post lookup, deterministic timestamp ties, integration and UI cases, smoke assertions and manual local seed. Existing MySQL schema and deployment files remain unchanged.
- Verified: `docker compose config --quiet`, `node --check scripts/seed-local.mjs`, `node scripts/demo-data.test.mjs` and `git diff --check` passed. In-memory seed created 5 users, 15 posts and 8 comments on the first run and zero rows on the second. Static TypeScript parser and relative import checks passed for 23 JS/JSX files.
- Pending: `PYTHON=python3 bash scripts/verify.sh` and `BLOG_URL=http://localhost:3000 bash scripts/smoke-test.sh` blocked at Git Bash startup (0xC0000022). Node 24 installed instead of 22. `npm.cmd ci --prefix blog-client --no-audit --fetch-retries=1` failed DNS resolution and offline cache was incomplete. Vitest and Vite unavailable. `docker compose up --build -d`, `docker compose ps` and `node scripts/seed-local.mjs` blocked by Docker engine access. Browser refused connection on port 3000. No live seed, browser flows or runtime ownership checks verified. Git metadata read-only and GitHub DNS unavailable. No dev branch, commit or push verified.

## 2026-12-19 — Application handover guides

- Changed: documented ten endpoints, authentication, business flows, database ownership and local debugging. Updated contributor guidance.
- Verified: compared controller mappings, request validators, Compose and Flyway migrations. Ran `git diff --check`.
- Pending: local runtime and live acceptance were outside this documentation review.

## 2026-12-19 — Dev handoff

- [PR #23](https://github.com/Vinh5905/blog_app_microservices/pull/23) changed frontend caching. [GitOps release](https://github.com/Vinh5905/blog-gitops/blob/ee24e97/environments/dev/release-values.yaml) selected only the frontend digest from the new source revision.
- [Edge checks](https://github.com/Vinh5905/blog-infra/blob/main/docs/cloudflare-security-dev.md) covered asset caching, headers and authenticated CRUD using a Python smoke test. The Windows Bash run stopped with curl 43.
- [GitOps #83](https://github.com/Vinh5905/blog-gitops/pull/83) verified refresh without a new rollout. This documentation update does not publish images or change runtime settings.

## 2026-12-12 — Prepare teammate handoff

- Changed: expanded AGENTS.md with local prerequisites, verification, release ownership across repositories and pending recovery work.
- Verified: compared instructions with scripts/verify.sh, scripts/smoke-test.sh and .github/workflows/backend-ci.yml. Documentation only.
- Pending: run the local setup on the incoming teammate’s machine. No deployment performed.

## 2026-12-12 — Align remaining dev acceptance milestones

- Changed: linked the dev plan and added GitOps, dashboard access, Cloudflare and final regression checks to NEXT-STEPS.
- Verified: reviewed the GitOps #51 Application policies and the exact webhook route in the Argo CD values. Documentation only.
- Pending: recovery drills, automation checks, protected dashboard access, edge controls and combined acceptance.

## 2026-12-12 — Reconcile application and dev acceptance documentation

- Changed: refreshed the README, handoff, architecture context, test and CI notes. Earlier pending items describe their original checkpoints.
- Verified: GitHub API GET [run 48857934698](https://github.com/Vinh5905/blog_app_microservices/actions/runs/48857934698) and its jobs endpoint returned success for e947c8b and all 18 jobs. GitOps release-values.yaml references that SHA. The recorded post-scale-in `BLOG_URL=https://dev.blogapp.todicode.tech bash scripts/smoke-test.sh` exited 0. No new runtime tests in this documentation update.
- Pending: isolated restore and RPO/RTO evidence, dependency follow-up and combined HPA-to-worker test. Staging and production remain outside dev acceptance.

This is the concise handoff log for implementation work. The architecture source of truth remains `Kien-truc-DevOps-BlogApp copy.md`.

## 2026-12-12 — Bound retries for transient Cosign signing failures

- Changed: route application and migration Cosign commands through a shared helper with three attempts, 5/15-second delays and a 180-second per-process timeout. Retry recognized OIDC JSON/service/network failures; keep signature, identity, issuer and authorization failures fatal and preserve existing release completion checks.
- Verified: PYTHON=python bash scripts/verify.sh passed on JDK17 with MSYS conversion overrides unset: 52 policy tests (including eight retry/CLI tests), 44 Java tests with the configured coverage gates, two frontend tests and production build. The first attempt stopped because Docker was not running; after starting Docker Desktop, the full suite passed with no skipped Java tests. Workflow YAML parsing, migration Bash syntax and git diff --check passed; a structural comparison confirmed the wrapper is the only workflow change. npm still reports the two previously observed moderate findings; no dependency or scan policy changed.
- Pending: PR CI, successful main application/migration signing and the resulting GitOps release PR. Local mocks do not prove remote OIDC/Rekor recovery; re-running an older workflow does not load this helper.

## 2026-12-11 — Add API request logs for trace correlation

- Changed: add an API request receipt logger to the WebFlux gateway and three Servlet backends, with three focused tests per module. Log only a fixed event name and HTTP method; skip management endpoints, preserve downstream execution/errors, and leave trace context injection to the existing Java Agent.
- Verified: PYTHON=python bash scripts/verify.sh passed with portable Temurin JDK17 and the MSYS conversion overrides unset: 44 policy tests, 44 Java unit/integration tests (including 12 new logger tests), configured coverage gates, two frontend tests and the production build. Docker Compose rebuilt the four Java images; six services were healthy and scripts/smoke-test.sh passed signup/login, posts/comments, malformed JWT rejection, ownership checks and post/comment cleanup.
- Verified runtime context: temporarily enabled the packaged Java Agent and the GitOps log pattern on all four local Java services, with OTLP exporters disabled. Three HTTP200 requests produced matching gateway/backend trace_id values for UserAuth, Post and Comment, with valid span_id values. Restored the original Compose environment; all six services remained healthy and the existing MySQL volume was preserved. This validates local MDC injection, not deployment or Loki/Tempo UI navigation on dev.
- Pending: source PR/CI, verified image release and dev preview checks, then end-to-end Loki/Tempo navigation before promotion. npm ci still reports the two previously observed moderate findings; no dependency or scan policy changes were made. Smoke tests leave two synthetic accounts; created posts/comments were cleaned up.

## 2026-12-11 — Patch glibc in Flyway migration images

- Changed: upgrade libc-bin, libc6 and locales in the shared flyway-base stage of migrations/Dockerfile. The main release after PR #18 stopped during the migration-userauthservice scan because CVE-2026-136270 was fixed in the application images but the migration runtime still contained glibc 2.35-0ubuntu3.15. No migration images were published by that failed job and the GitOps PR job was skipped.
- Verified: all three local migration images retain runtime UID/GID 10001:10001 and contain libc-bin, libc6 and locales 2.35-0ubuntu3.19. Trivy 0.74.0 scanned OS and Java dependencies for each image using security/trivy/trivy.yaml and the same HIGH/CRITICAL, ignore-unfixed and exit-code policy as CI; all three scans exited 0 with no blocking findings. The user reported the successful build/Flyway version-check loop. git diff --check passed.
- Pending: commit/push, PR review and merge, successful main migration build/scan/publication/signature verification, and the resulting GitOps release PR. The migration job currently runs on main pushes; local migration scan evidence does not imply a PR migration gate or a successful database migration.

## 2026-12-11 — Package the OpenTelemetry Java Agent

- Changed: package OpenTelemetry Java Agent 2.34.0 in the gateway and three backend runtime images using a checksum-verified download and a read-only JAR owned by the existing non-root app user. Preserve the application entrypoints; agent activation remains a separate GitOps runtime change.
- Verified: Docker downloaded the official agent artifact and matched SHA-256 da44154cea128257779c8a782b9651fd7c0c6aa177cd3810f9a867ac8509555d. The user verified agent loading with Java 17 in the gateway image. With portable Temurin JDK 17.0.21.1+2 and MSYS_NO_PATHCONV/MSYS2_ARG_CONV_EXCL unset, PYTHON=python bash scripts/verify.sh passed 44 policy tests, 32 Java unit/integration tests, all Java coverage gates, two frontend tests and the production build. git diff --check passed. The user reported a successful Compose smoke test covering same-origin signup/login, posts/comments, malformed JWT rejection (401), ownership rejection (403) and post/comment cleanup.
- Pending: review PR security scans and the two moderate npm audit findings reported by npm ci, publish the updated images, enable the agent through GitOps and verify real application traces through Alloy/Tempo. No application tracing deployment is claimed by the local checks.

## 2026-12-03 — Prepare application metrics and patch frontend dependencies

- Changed: add the gateway Prometheus registry, expose management metrics on port 9090, application tags and HTTP histograms in four Java services, and permit the exact backend metrics endpoint. Upgrade react-router-dom/react-router to 7.18.7 and the frontend runtime BusyBox, busybox-binsh and ssl_client packages to at least 1.37.0-r32 while preserving UID 101.
- Verified: [full PR CI run 46938853397](https://github.com/Vinh5905/blog_app_microservices/actions/runs/46938853397) passed on c92a149268ff7c70c6ce57d31ab2968de17dfc97: four JDK17 verifies, frontend tests/build, Backend test gate, Gitleaks, all four Sonar jobs and Sonar quality gate, Trivy source and image gates. The image artifact reports zero HIGH/CRITICAL findings in all five application images. The preceding manual run also confirmed the three frontend BusyBox packages at 1.37.0-r32.
- Release: PR #17 merged as 4c488d24e7509560f6c143d509e41bab80a43a05. Main CI run 46941612211 succeeded after retrying a GHCR push EOF and a failed GitHub compare API call. Application and migration publication succeeded in attempt 2; the GitOps PR job succeeded in attempt 3. [GitOps PR #12](https://github.com/Vinh5905/blog-gitops/pull/12) changes only release-values.yaml; all eight image digests match the application/migration release artifacts for this source SHA.
- Pending: GitOps PR CI/review and merge, deployment after dev is resumed, live metrics endpoint checks, and GitOps discovery. AWS dev remains shut down; this release has not been deployed.

## 2026-12-02 — Verify the automated dev release after promotion

- Changed: completed the release from source main 41f5fa8 through the GitHub App image-update PR, Argo CD reconciliation and manual blue/green promotion on dev. Operational checks only; application code and infrastructure were not changed in this verification batch.
- Verified: both blogapp-dev and blogapp-dev-config are Synced/Healthy at GitOps revision d318a51462628894500fee07b0ab00bca640cfa3. All three migration Jobs completed using the expected images; all five active Rollouts are Healthy with one Ready replica each. Eight preview readiness/HTML/CORS checks passed before promotion. Thirteen HTTPS/API smoke checks passed after promotion, covering frontend HTML/JavaScript, signup/login, posts, comments, malformed JWT rejection (401) and ownership rejection (403). The created comment and post were deleted successfully (204); two synthetic smoke accounts remain. [Documentation-only main CI](https://github.com/Vinh5905/blog_app_microservices/actions/runs/46698134621) passed with heavy test/scan jobs and all image publication/GitOps PR jobs skipped.
- Pending: none for this release verification. Per-AZ worker capacity and monitoring/observability remain separate dev milestones.

## 2026-12-01 — Automate dev GitOps PRs and filter documentation changes

- Changed: add a GitHub App job that creates or updates a dev GitOps PR from the verified application and migration image manifests. Classify PR and push changes so root docs/images, existing READMEs, AGENTS.md and Dependabot configuration skip heavy verification and image publication; keep Gitleaks and lightweight policy checks. Application assets, test inputs and unknown paths still require CI, and manual dispatch runs full verification. Use the same policy when checking release freshness so newer documentation-only commits do not invalidate an otherwise current release. Fix `scripts/verify.sh` to discover tests from the repository root using the relative `scripts` path and allow selecting Python with `PYTHON=python` on Git Bash.
- Verified: the repaired verify.sh policy phase passed all 44 tests under Git Bash; shell syntax and actionlint 1.7.12 passed. [Source PR #14](https://github.com/Vinh5905/blog_app_microservices/pull/14) CI passed, then [main CI run 46693976771](https://github.com/Vinh5905/blog_app_microservices/actions/runs/46693976771) passed all 18 jobs and published the five application and three migration images. The GitHub App automatically opened [GitOps PR #7](https://github.com/Vinh5905/blog-gitops/pull/7), changing only environments/dev/release-values.yaml. All eight digests exactly matched the verified-release and migration-evidence artifacts from that run; the GitOps Helm render and Checkov steps passed.
- Pending: none; deployment and promotion were verified on 2026-12-02 as recorded above.


## 2026-11-29 — Configure browser origins for BlogApp dev

- Changed: userauthservice, postservice, and commentservice read APP_CORS_ALLOWED_ORIGINS with localhost:3000 as the local default. Added dev and SSM preview origins in the GitOps ConfigMaps and updated HTTP integration tests.
- Verified: Java unit and integration tests and configured JaCoCo checks passed on JDK 17. Frontend test and build passed. The isolated Docker Compose stack passed scripts/smoke-test.sh with an Origin header. An unlisted origin returned 403. Helm rendered the expected allowlist in all three backend ConfigMaps.
- Pending: publish the updated backend images, sync GitOps dev configuration, and repeat the browser smoke test on dev.

## 2026-11-18 — Use Maven Central mirror inside Java Docker builds

- Changed: set the Maven Wrapper distribution mirror in each Java build stage and explicitly use module-local Maven settings for dependency warm-up and packaging. Each settings file matches the existing CI Maven Central mirror and is copied by the existing module build context.
- Verified: all four Docker builds downloaded Maven and reached dependency resolution through the mirror. The four settings files parse as XML and match the CI settings.
- Pending: complete local builds, verify and smoke tests, and confirm the PR image gate.

## 2026-11-17 — Patch Flyway migration images

- Changed: assembled Flyway OSS CLI 11.14.1, MySQL support and checksum-pinned Connector/J 8.4.0 on the patched Temurin 17 runtime. The three targets share the patched base, run as UID/GID 10001 and default to migrate with clean disabled.
- Verified: all three linux/amd64 images built and migrated empty MySQL 8.4.0 databases over TLS under a read-only root filesystem. The databases had 2/1/1 successful history entries. Validate, repeat migrate and rejection of clean passed for every target. Trivy reported zero HIGH/CRITICAL Dockerfile configuration findings. The Flyway 11.14.1 compatibility warning for MySQL 8.4 was present in the local runs.
- Pending: confirm vulnerability scans against the publication policy and the first main-branch GHCR release.

## 2026-11-17 — Patch runtime OS image findings

- Changed: refreshed the pinned Java 17 Jammy runtime base. Applied current APT fixes for apt, Brotli, and OpenSSL in the four Java images and upgraded the packages reported by Trivy in the Alpine frontend image.
- Verified: the preceding workflow built all five images and identified fixable OS package findings in each. Backend, frontend, Sonar, and Trivy source checks passed on that revision.
- Pending: confirm the rebuilt images, local smoke test, and updated Trivy image gate.

## 2026-11-17 — Fix frontend build after Alpine package rotation

- Changed: refreshed the unprivileged Nginx base digest and set the minimum patched libexpat version to 2.10.0-r0. Alpine can serve a newer security revision when it removes superseded packages.
- Verified: PR CI identified the removed 2.8.5-r0 package as the build failure. Verified the new base digest and the Alpine 3.24 linux/amd64 package version. The preceding revision passed the full local verify and the GitHub backend, frontend, Sonar, and Trivy source gates.
- Pending: confirm the image gate on the updated PR.

## 2026-11-17 — Patch Spring MVC and Vite findings

- Changed: upgraded user, post, and comment services to Spring Boot 4.0.9 and Spring Framework 7.0.10, with the Flyway starter, Jackson 2 compatibility, and updated integration-test dependencies. Upgraded Vite to 8.3.8.
- Verified: built and started all six Compose containers. The same-origin smoke test passed signup, login, post and comment operations, invalid JWT handling, and ownership checks. Frontend tests and production build passed on Node 22.
- Pending: confirm the updated Java integration tests and Trivy gates on PR #10.

## 2026-11-17 — Stabilize Maven downloads in backend CI

- Changed: use the configured Google Maven Central mirror for Maven Wrapper, module verification, Sonar and Trivy after repeated HTTP 429 responses. Key the Maven caches on the applicable POMs and shared settings.
- Verified: the mirror returned HTTP 200 for the Maven 3.9.9 distribution, Sonar and Maven install plugins, and the patched Spring WebFlux POM. The preceding PR revision passed the full local verify and Compose smoke test.
- Pending: confirm Trivy source and image gates on the updated PR.

## 2026-11-17 — Fix migration PR CI findings

- Changed: run Flyway images with UID and GID 10001, update the frontend lockfile to patched dependency versions, and upgrade API Gateway to Spring Boot 4.0.9 with Spring Cloud 2025.1.4. Gateway route tests now bind to the actual test server port.
- Verified: five Gateway tests passed on Java 17, two frontend tests and the production build passed on Node 22, and Trivy config reported zero findings for the Flyway Dockerfile. The Flyway user image ran as UID 10001.
- Pending: confirm PR CI and resolve fixable HIGH vulnerabilities in the Flyway base image before the first publish on main.

## 2026-11-17 — Publish Flyway migration images from CI

- Changed: added one Dockerfile with Flyway targets for `userauthservice`, `postservice`, and `commentservice`. Backend CI builds and scans the migration images on `main`, signs the GHCR digests with Cosign, and records them in `migration-release.json`.
- Verified: built all three `linux/amd64` image targets locally. `docker run --rm --entrypoint ls "blogapp-migration-${service}:dev" -1 /flyway/sql` showed V1 and V2 for `user`, and V1 for `post` and `comment`.
- Pending: verify the first migration publish on GitHub Actions and run the resulting images against dev RDS through the GitOps migration Jobs.

## 2026-10-16 — Start local BlogApp on Windows

- Changed: created an ignored `.env` with random local database/JWT values and started the six-container Compose stack at `http://localhost:3000`.
- Verified: `docker compose config --quiet` and `docker compose up --build -d --wait --wait-timeout 300` passed; all six containers are healthy. `bash scripts/verify.sh` passed in a temporary Java 17/Node 22 Linux container (32 policy tests, 31 Java tests with integration/coverage gates, two frontend tests and production build). `bash scripts/smoke-test.sh` passed through the published frontend port from Linux; frontend HTML, JavaScript and CSS returned HTTP 200.
- Pending: npm install audit reported three dependency findings (two moderate, one high); dependency remediation is outside this local startup batch.

## 2026-09-30 — Patch live Jackson finding from PR CI

- Changed: overrode Spring Boot's Jackson BOM from 2.21.4 to 2.21.7 in all four Java modules after the refreshed Trivy database reported fixable HIGH `CVE-2026-68497`; stayed within the existing Jackson 2.21 LTS patch line.
- Verified: `bash scripts/verify.sh` passed all policy tests, four independent Maven builds including integration tests and existing JaCoCo gates, and the frontend test/build; every packaged Java artifact contains `jackson-databind-2.21.7.jar`.
- Pending: clean Trivy source/image gates on PR #6.

## 2026-09-30 — Add production Gitleaks gate

- Changed: added the checksum-pinned `Gitleaks secret gate` for full reachable Git history and the current tracked tree, fail-closed policy/report validation, redacted 14-day evidence, and source-SHA-bound release verification before GHCR publication. Added policy/release regressions and the production runbook; no suppression or baseline exception was introduced.
- Verified: Gitleaks 8.30.1 scanned the 17-commit reachable history and proposed tracked tree with 0 findings; a temporary fake AWS credential was blocked with one fully redacted finding. `python3 -m unittest discover -s scripts -p 'test_*.py' -v` passed 32 tests; actionlint 1.7.12 and `git diff --check` passed. `bash scripts/verify.sh` passed four independent Maven clean verifies including Testcontainers/coverage, two frontend tests and the Vite production build.
- Pending: push PR CI, clean/intentional-finding remote acceptance runs, and owner addition of `Gitleaks secret gate` to the active `main` ruleset.

## 2026-09-26 — Fix Trivy suppression, inventory and artifact retry gaps

- Changed: added a preflight rejecting native ignore files and inline Trivy/tfsec suppressions; all scans explicitly select the scanner config and an empty ignorefile. Image policy requires OS package inventory and, for Java services, the matching application JAR plus nested Spring Boot inventory. Publish consumes producer artifact IDs through job outputs and rejects absent/invalid IDs before download, so a consumer retry does not invent artifact names for a new attempt.
- Verified: 25 Python regression tests passed, including ignore bypasses, missing Java inventory blocking all pushes, and producer IDs surviving a consumer attempt change. `bash scripts/verify.sh` passed four independent Maven clean verifies/coverage gates, two frontend tests and build. Actionlint, shell syntax and `git diff --check` passed. Real Trivy config scan with explicit config/empty ignorefile passed on all five Dockerfiles; all five previously downloaded CI image reports passed the stronger inventory checks, while the original bypass fixture was rejected.
- Pending: new PR CI and a real isolated GitHub artifact retry regression; results will be attached to PR #3. Owner ruleset activation and first trusted main GHCR/Cosign release remain external acceptance steps.

## 2026-09-26 — Reject missing latest release evidence during scheduled scans

- Changed: daily rescan only selects the newest successful main run; missing or expired evidence fails instead of falling back to an older published candidate.
- Verified: `python -m unittest discover -s scripts -p 'test_*.py' -v` passed 17 tests, including the missing-manifest regression. Initial GitHub run 36232554559 passed frontend, all four backend builds and all four Sonar analyses before being superseded by the rescan fix. Final GitHub run results and artifacts are tracked on [PR #3](https://github.com/Vinh5905/blog_app_microservices/pull/3).
- Pending: final PR source/image gate run, owner ruleset activation, first trusted main publication and scheduled-rescan execution.

## 2026-09-26 — Remediate dependencies and enforce Trivy release gates

- Changed: upgraded four independent Java modules to Boot 3.5.16/Cloud 2025.0.3 with Netty/Tomcat/BouncyCastle fixes and the new gateway route namespace; replaced CRA with Vite/Vitest and two login tests; pinned container bases and patched frontend libexpat. Source scans include dev dependencies. CI adds frontend and enforcing five-image gates on PRs, main-only GHCR digest publishing with Cosign signatures/SBOM/provenance verification, completion manifests, and daily published-digest rescans. Added architecture decision and owner handoff; no security exceptions were added.
- Verified: `bash scripts/verify.sh` with JDK 17 passed all four Maven clean verifies, JaCoCo checks, two frontend tests and Vite build. `docker compose --project-name blogapp-trivy-hardening --env-file <temporary-env> up --build -d` produced six healthy containers; `bash scripts/smoke-test.sh` passed same-origin API, malformed JWT and ownership checks, including after the libexpat rebuild. Trivy 0.74.0 source scan with `--include-dev-deps`, config scan and five exact-image-ID scans passed enforce policy: 0 fixable HIGH/CRITICAL source/image findings, 0 HIGH/CRITICAL config findings, 0 suppressed; five CycloneDX SBOMs generated. `python -m unittest discover -s scripts -p 'test_*.py' -v` passed 16 policy/release/rescan tests; actionlint and `bash -n scripts/build-scan-images.sh` passed.
- Pending: actual GitHub PR verification; owner activation and negative acceptance of required Trivy/frontend checks (current account has push but no admin); first trusted main GHCR/Cosign release and scheduled-rescan run. Mocked publication tests are not registry/signature execution evidence. GitOps/CD and other security tools remain separate architecture milestones.

## 2026-09-25 — Prepare Maven cache for Trivy on GitHub

- Changed: source scanning waits for the backend gate, restores the gateway Maven cache, resolves all four modules before scanning, and records scanner/source metadata before dependency resolution. Missing Maven metadata uses Google's public Maven Central mirror through scanner-specific configuration; merged main's Sonar integration into the Trivy branch.
- Verified: `./mvnw -B -ntp dependency:go-offline -DskipTests` passed for all four modules with JDK 17; `bash scripts/verify.sh` passed on the merged branch after starting Docker. GitHub run [36143792724](https://github.com/Vinh5905/blog_app_microservices/actions/runs/36143792724) passed backend/Sonar gates, both Trivy scans, Compose validation and artifact upload; source policy correctly failed on 244 fixable HIGH/CRITICAL findings, config had 0. The mirror resolved the HTTP 429 failures seen in prior runs. Added six policy regression tests and post-scan database metadata recording to CI; local tests and actionlint passed.
- Verified: final code commit 471a852 passed backend/Sonar and Trivy execution/policy tests in PR run 36144756912; its source gate correctly failed on 244 findings. Manual run 36144854263 passed the Trivy image baseline job; downloaded artifacts contained five matching image IDs, five CycloneDX SBOMs and 186 findings. The overall manual run is not green: source policy fails, and the inherited Sonar condition skips analysis on a non-main manual run while its aggregate gate fails.
- Pending: remediate 244 source findings and 186 image findings; complete release/ruleset acceptance criteria.

## 2026-09-25 — Added Trivy source and image baseline CI

- Changed: added pinned Trivy source/config PR checks, a five-image post-merge audit and CycloneDX artifacts, a fail-closed exception policy with tests, explicit non-root frontend Docker user, LF checkout rules, and `docs/TRIVY-PRODUCTION-CI.md`.
- Verified: `bash scripts/verify.sh` with JDK 17 passed four independent Maven verifies plus frontend test/build; `docker compose --project-name blogapp-trivy-verify --env-file <temporary-env> up --build -d` made all six containers healthy, and `bash scripts/smoke-test.sh` passed. Local Trivy v0.74.0 scanned five source manifests (244 fixable HIGH/CRITICAL), five Dockerfiles (0 HIGH/CRITICAL), and five built image IDs (186 fixable HIGH/CRITICAL); five CycloneDX SBOMs were generated. Six policy unit tests, `actionlint` on backend CI, and `docker compose config --quiet` passed. The source enforce policy correctly failed on the measured debt.
- Pending: remediate source/image findings, verify actual GitHub Actions runs and exception expiry behavior on PRs, then enable required checks and implement the digest-based GHCR release gate. SonarQube Cloud remains unconfigured.
## 2026-09-25 — Prepared Sonar integration branch with documented tests

- Changed: added purpose-and-risk comments to 31 Java test methods across the four services; carried the validated Sonar CI configuration into a separate integration branch.
- Verified: `JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home PATH=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home/bin:$PATH ./scripts/verify.sh` passed four independent Maven builds, 31 Java tests, JaCoCo checks, and the frontend production build; frontend currently has no tests. `git diff --check` passed.
- Pending: review and merge the integration PR, confirm backend Sonar analysis on `main`, and run the manual frontend baseline.

## 2026-09-25 — Enabled required backend and Sonar checks

- Changed: activated the `main` ruleset requiring a PR, `Sonar quality gate`, and `Backend test gate` from GitHub Actions.
- Verified: PR #2 run 36094511394 passed four backend verifies, four Sonar scans, four SonarQube Cloud checks, and both aggregate gates; GitHub shows ruleset 23979594 Active for `main`.
- Pending: create a review-ready integration PR after validation, confirm a baseline run on `main`, and run the manual frontend baseline.

## 2026-09-25 — Added SonarQube Cloud CI configuration

- Changed: mapped the five supplied Sonar project keys; added four backend scans after JaCoCo and a failing aggregate Sonar gate; added a manual frontend baseline scan and documented the required GitHub secret/variable.
- Verified: both workflow YAML files parsed; all four project mappings and the aggregate gate were checked; `./scripts/verify.sh` passed four independent Maven builds, JaCoCo checks and the frontend production build with local network/Docker access; all four JaCoCo XML and bytecode inputs exist.
- Pending: run real Sonar analyses on main and an internal PR, inspect scope/coverage, then enable required checks; frontend tests and LCOV remain pending.

## 2026-09-25 — Documented API Gateway tests

- Changed: added purpose-and-risk comments to all 5 API Gateway test methods covering context startup, auth/post/comment routing, path and query preservation, upstream response propagation, route isolation, and unknown paths.
- Verified: `cd api-gateway-server && ./mvnw -B -ntp clean verify` passed 1 context test and 4 WireMock route integration tests; the JaCoCo report was generated.
- Pending: none.

## 2026-09-25 — Documented comment service tests

- Changed: added purpose-and-risk comments to all 8 comment service test methods covering timestamps, post filtering, ordering, ownership, validation, JWT contracts, and missing resources.
- Verified: `cd commentservice && ./mvnw -B -ntp clean verify` passed 5 unit tests and 3 MySQL 8.4 Testcontainers integration tests; the JaCoCo coverage checks passed.
- Pending: none.

## 2026-09-25 — Documented post service tests

- Changed: added purpose-and-risk comments to all 7 post service test methods covering timestamps, ownership, validation, JWT contracts, feed ordering, and missing resources.
- Verified: `cd postservice && ./mvnw -B -ntp clean verify` passed 4 unit tests and 3 MySQL 8.4 Testcontainers integration tests; the JaCoCo coverage checks passed.
- Pending: none.

## 2026-09-25 — Documented user authentication tests

- Changed: added purpose-and-risk comments to all 11 test methods covering JWT behavior, user/role service logic, HTTP authentication contracts, and the V1-to-latest Flyway migration.
- Verified: `cd userauthservice && ./mvnw -B -ntp clean verify` passed 7 unit tests and 4 MySQL 8.4 Testcontainers integration tests; the JaCoCo coverage checks passed.
- Pending: none.

## 2026-09-25 — Designed SonarQube Cloud CI gate

- Changed: added `docs/SONARQUBE-CLOUD-CI-DESIGN.md` for five monorepo projects, staged backend/frontend Quality Gates, coverage imports, CI checks, token boundaries, failure handling, and acceptance evidence.
- Verified: cross-checked the design against the current architecture, backend workflow, Maven JaCoCo setup, and frontend test gap; documentation whitespace and `git diff --check` passed. No Sonar analysis or GitHub ruleset was run.
- Pending: configure SonarQube Cloud projects, implement CI scans and frontend tests, enable required checks, and collect remote run evidence.

## 2026-09-20 — Updated and automated GitHub Actions pins

- Changed: upgraded backend CI to immutable `actions/checkout` v7.0.1, `actions/setup-java` v6.0.1, and `actions/upload-artifact` v7.0.1 SHAs; pinned both jobs to Ubuntu 24.04; disabled persisted checkout credentials; added weekly Dependabot updates for GitHub Actions.
- Verified: both GitHub YAML files parsed successfully; every workflow `uses:` reference passed the 40-character SHA check; `./scripts/verify.sh` passed all four Maven builds and the frontend production build when run with the local-network/Docker permissions required by WireMock and Testcontainers; GitHub-hosted `Backend CI` run 35504921337 passed all four module jobs, report uploads, and the aggregate test gate.
- Pending: none.

## 2026-09-20 — Expanded backend testing handoff

- Changed: rewrote `docs/BACKEND-TESTING-PLAN.md` as a detailed phase record covering the original baseline, decisions, Maven lifecycle, API/JWT contracts, per-module test matrix, implementation mapping, CI behavior, acceptance evidence, explicit gaps, and ordered follow-up work.
- Verified: cross-checked every listed test and status against the current test sources/POMs; `git diff --check` passed.
- Pending: implement the security/HTTP and gateway-resilience cases marked `Pending` in sections 6 and 12 of the plan.

## 2026-09-20 — Implemented backend production test phase

- Changed: added the backend testing plan; standardized validation/status/error responses; hardened JWT and ownership handling; added the unique-email Flyway migration; added JUnit/Mockito unit tests, MySQL 8.4 Testcontainers HTTP/security tests, Flyway upgrade tests, WireMock gateway route tests, Surefire/Failsafe/JaCoCo gates, and the pinned GitHub Actions backend matrix gate; extended smoke coverage for malformed JWT and cross-user deletion.
- Verified: `JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home PATH=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home/bin:$PATH ./scripts/verify.sh` passed 31 Java tests across four independent Maven builds plus the frontend production build; auth/post/comment JaCoCo line coverage was 92.26%/93.28%/92.54% and branch coverage was 70.00%/72.22%/72.22%; `docker compose up --build -d` completed with all six containers healthy; `./scripts/smoke-test.sh` passed same-origin auth/post/comment flows, malformed JWT 401, cross-user 403, and owner cleanup.
- Pending: frontend Jest/component and Playwright E2E tests; frontend dependency audit/CRA migration; broader security scanning and trusted image release stages.

## 2026-09-20 — Added implementation roadmap

- Changed: added `docs/NEXT-STEPS.md` with the reviewed project status, milestone gaps, ordered implementation phases, acceptance evidence, and immediate checklist.
- Verified: documentation structure reviewed and `git diff --check` passed.
- Pending: begin Phase 1 by adding backend security/ownership tests, MySQL integration tests, and frontend component tests.

## 2026-09-18 — Runtime baseline aligned with source audit

- Changed: replaced Eureka/Config Server runtime dependencies with explicit service URLs; corrected three gateway routes and same-origin frontend API calls; standardized backend container ports; externalized DB/JWT settings; added Actuator/Prometheus endpoints and graceful shutdown.
- Changed: restored Maven Wrapper metadata; removed unused cross-service executable-JAR dependencies; added isolated H2 context tests; made Flyway migrations database-scoped.
- Changed: invalid JWTs now return 401; post/comment authors come from authenticated JWT identity; delete operations enforce ownership; signup checks the submitted email.
- Changed: added non-root multi-stage images, MySQL/bootstrap Compose stack, independent database users, local verification/smoke scripts, and agent handoff instructions.
- Removed: obsolete `config-server` and `discovery-server` modules plus generated/cache directories after confirming the target runtime contains five modules.
- Fixed during runtime verification: configured the Nginx document root so the SPA no longer loops to HTTP 500; made invalid-JWT responses return JSON HTTP 401 without an error redispatch; disabled Watchman in the repeatable frontend test command.
- Verified: `scripts/verify.sh` completed all four Maven builds/tests plus frontend test/build; Docker built all five application images; MySQL and all five application containers are healthy; `scripts/smoke-test.sh` passed signup, login, post, and comment flows through `http://localhost:3000`; malformed JWT returned HTTP 401.
- Pending: the React/CRA dependency tree reports 71 audit findings and has no component tests; frontend lint and Spring Security DSL deprecation warnings remain. Kubernetes/Helm, CI, Terraform/Ansible, GitOps, and the wider observability stack remain for later architecture milestones.
