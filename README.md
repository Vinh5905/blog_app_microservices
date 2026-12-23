# Blog Application: Microservice Orchestration

A Java microservices blog application with a React frontend, Spring Cloud Gateway, and three Spring Boot business services. Runtime discovery uses platform DNS and configuration comes from environment/secret injection; Eureka and Spring Cloud Config are no longer runtime dependencies.

## Dev release

[Open BlogApp](https://blogapp-dev.todicode.tech) · [Handoff](docs/NEXT-STEPS.md) · [Documentation](docs/README.md) · [Final acceptance](https://github.com/Vinh5905/blog-infra/blob/main/docs/final-acceptance-dev.md)

| Artifact | Source revision | Evidence |
|---|---|---|
| React client, gateway and three backend services | [196b42e](https://github.com/Vinh5905/blog_app_microservices/pull/28) | [Build, scan and sign](https://github.com/Vinh5905/blog_app_microservices/actions/runs/50770990759) |
| Three Flyway migration images | [196b42e](https://github.com/Vinh5905/blog_app_microservices/pull/28) | [GitOps release PR #85](https://github.com/Vinh5905/blog-gitops/pull/85) · [All eight digests](https://github.com/Vinh5905/blog-gitops/blob/main/environments/dev/release-values.yaml) |

These revisions identify the release selected in Git. Check the active Service selector and running image IDs before reporting what serves traffic.

Source CI publishes images. A separate GitOps PR selects the digests. [GitHub Webhook](https://github.com/Vinh5905/blog-gitops/blob/main/docs/github-webhook-dev.md) triggers a refresh in Argo CD. A changed Pod template starts a rollout. Check [preview and analysis](https://github.com/Vinh5905/blog-gitops/blob/main/docs/bluegreen-analysis.md) before manual promotion.

## Architecture

![BlogApp on AWS with GitOps delivery, blue-green deployments, monitoring and recovery](images/blogapp-dev-architecture.png)

[Full-size diagram (4800 × 3100)](images/blogapp-dev-architecture.png) · [Interactive architecture map](https://vinh5905.github.io/blogapp-architecture/#overview)

### Request flow

~~~mermaid
flowchart LR
  Browser --> CF[Cloudflare] --> ALB --> Traefik
  Traefik -->|Web| UI[React and Nginx]
  Traefik -->|/api| GW[Spring Cloud Gateway]
  GW --> Auth[UserAuth]
  GW --> Post[Post]
  GW --> Comments[Comment]
  Auth --> U[(userdb)]
  Post --> P[(postdb)]
  Comments --> C[(commentdb)]
~~~

Dev uses three logical databases on one RDS MySQL instance. In local Compose, Nginx proxies API calls directly to the gateway. See [infrastructure and access paths](https://github.com/Vinh5905/blog-infra) for the Kubernetes deployment.

## Features

1. **Home Page:** Displays a list of all posts by all users, ordered by the most recent.
2. **Signup Page:** Collects basic information to register a new user.
3. **Login Page:** Authenticates users via JWT token authentication, enabling them to comment on existing posts and create new posts.
4. **Add Post Page:** Allows users to create new posts.
5. **Add Comment Page:** Enables users to comment on posts posted by themselves or other users.
6. **Content Management:** Users can delete their own posts and comments.

## Screenshots
**Signup**
<img src="images/signup.png" alt="Home-Signup"/></br></br>

**CreatePost**
<img src="images/createPost.png" alt="Create Post"/></br></br>

**Comment**
<img src="images/posts.png" alt="Posts"/>

## Components

<img src="images/datamodel.png" alt="Data Model" width="600" height="500">

1. **API Gateway:** Routes same-origin `/api` requests to internal services.
2. **Authorization Service:** Handles authentication and token issuance.
3. **Post Service:** Manages blog posts, including creation, retrieval, and owner-only deletion.
4. **Comment Service:** Manages comments, including creation, retrieval, and owner-only deletion.
5. **Blog Client:** Builds to static assets served by Nginx, which proxies `/api` to the gateway.

## JWT and Spring Security Architecture

<img src="images/JWT-SpringSecurity.png" alt="JWT-SpringSecurity" width="500" height="400">

1. **SecurityConfig:** Configures security settings for the application.
2. **JwtAuthenticationFilter:** Intercepts requests to validate JWT tokens.
3. **JwtUtil:** Handles creation, parsing, and validation of JWT tokens using the jjwt library.
4. **CustomUserDetailsService:** Loads user-specific data.
5. **AuthenticationController:** Provides tokens in responses for successful login requests.

## React Application Structure

<img src="images/React-components.png" alt="React-components" width="600" height="500">

1. **App Component (`App.js`):**
   - Root component
   - Sets up routing
   - Wraps the application with AuthProvider

2. **Authentication Context (`AuthContext.js`):**
   - Manages global authentication state
   - Provides login, logout, and signup functions
   - Checks and maintains authentication status

3. **API Services:**
   - `userAuthAPI.js`: Handles authentication-related API calls
   - `postAPI.js`: Manages post-related API calls
   - `commentAPI.js`: Handles comment-related API calls

4. **Components:**
   - `Navbar.js`: Navigation bar with conditional rendering based on auth status
   - `Home.js`: Main page, displays posts for authenticated users
   - `Login.js`: Handles user login
   - `SignUp.js`: Manages user registration
   - `PostList.js`: Displays list of posts with options to add/view comments
   - `AddComment.js`: Form for adding new comments
   - `ViewComments.js`: Displays comments for a specific post

## Database

- The application was developed using MySQL 8.4.0.
- On dev, three dedicated Flyway images run as PreSync Jobs. Verify migration history separately from application readiness.

## Tech Stack

- Java
- Spring Boot
- Spring Data JPA
- Spring Security
- Spring MVC
- React
- MySQL
- Maven
- Docker

## Local run

Requirements: Docker with Compose. Copy `.env.example` to `.env` and replace every example value, then run:

```bash
docker compose up --build -d
docker compose ps
./scripts/smoke-test.sh
```

Open <http://localhost:3000>. Only the frontend is published; it forwards `/api` to the internal gateway. Stop the stack with `docker compose down`. Add `-v` only when you intentionally want to delete local MySQL data.

## Verification

For live dev smoke tests, read [the test data and cleanup notes](docs/NEXT-STEPS.md) first. Run `./scripts/verify.sh` for clean independent backend tests and the frontend test/build. See `AGENTS.md` and `docs/CHANGELOG.md` before continuing implementation.

