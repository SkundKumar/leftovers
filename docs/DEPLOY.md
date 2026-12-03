# Azure App Service deployment

The API and web workflows deploy to separate Azure App Service Linux web apps.
Both workflows use Node.js 22, run `npm ci` and `npm run build`, and deploy the
app directory with its `node_modules` and build output. Set each App Service
runtime stack to Node.js 22 and its startup command to `npm run start`.

## Web app settings

Set the following server-side application settings on the frontend web app:

- `NODE_ENV`
- `CLERK_SECRET_KEY`
- `STRAPI_API_TOKEN`
- `GEMINI_API_KEY`
- `UNSPLASH_ACCESS_KEY`
- `ARCJET_KEY`
- `EMBEDDING_MODEL`
- `EMBED_DIMS`
- `ENABLE_RAG`
- `ENABLE_RAG_GROUNDING`
- `ENABLE_NUTRITION_RAG`

The following public values are embedded into the frontend build, so add them
as GitHub Actions variables (or secrets with corresponding workflow changes):

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL`
- `NEXT_PUBLIC_STRAPI_URL`

The frontend code explicitly reads `NEXT_PUBLIC_STRAPI_URL`; the Clerk values
are used by Clerk's Next.js integration.

## API app settings

Set these Strapi application settings on the API web app:

- `NODE_ENV`
- `PUBLIC_URL`
- `HOST`
- `PORT`
- `APP_KEYS`
- `API_TOKEN_SALT`
- `ADMIN_JWT_SECRET`
- `TRANSFER_TOKEN_SALT`
- `ENCRYPTION_KEY`
- `DATABASE_CLIENT`
- `DATABASE_URL`
- `DATABASE_SSL`

The Strapi database config also accepts these optional `DATABASE_*` settings
when they are part of the existing Neon connection configuration:
`DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`,
`DATABASE_PASSWORD`, `DATABASE_SSL_KEY`, `DATABASE_SSL_CERT`,
`DATABASE_SSL_CA`, `DATABASE_SSL_CAPATH`, `DATABASE_SSL_CIPHER`,
`DATABASE_SSL_REJECT_UNAUTHORIZED`, `DATABASE_SCHEMA`,
`DATABASE_CONNECTION_TIMEOUT`, `DATABASE_POOL_MIN`, `DATABASE_POOL_MAX`,
`DATABASE_IDLE_TIMEOUT`, and `DATABASE_CREATE_TIMEOUT`. `DATABASE_FILENAME`
is only used for SQLite. Use the existing Neon configuration values; this guide
does not prescribe database values.

## GitHub Actions settings

Add these GitHub secrets:

- `AZURE_API_PUBLISHPROFILE`
- `AZURE_WEB_PUBLISHPROFILE`

Add these GitHub Actions variables:

- `AZURE_API_APP_NAME`
- `AZURE_WEB_APP_NAME`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL`
- `NEXT_PUBLIC_STRAPI_URL`

The public variables are supplied to `npm run build` because Next.js embeds
`NEXT_PUBLIC_*` values into the generated frontend bundle.

## Azure portal setup

1. Create two Linux App Service web apps, one for the Strapi API and one for the
   Next.js frontend, using the Node.js 22 runtime stack.
2. Set each app's startup command to `npm run start`.
3. Add the corresponding environment settings listed above in each app's
   **Configuration > Application settings**.
4. Download each web app's publish profile and save it as the matching GitHub
   secret. Add both app names and the frontend public build variables as GitHub
   Actions variables.
5. Deploy with a push to `main` that changes the respective `backend/**` or
   `frontend/**` files, or run the workflow manually using **Actions**.
