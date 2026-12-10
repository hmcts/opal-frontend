FROM hmctsprod.azurecr.io/base/node:24-alpine AS dependencies

WORKDIR /opt/app
USER hmcts
ENV CYPRESS_INSTALL_BINARY=0

COPY --chown=hmcts:hmcts package.json yarn.lock .yarnrc.yml ./
COPY --chown=hmcts:hmcts .yarn/ ./.yarn/
COPY --chown=hmcts:hmcts patches/ ./patches/
RUN corepack yarn install --immutable

FROM dependencies AS build

COPY --chown=hmcts:hmcts angular.json tsconfig.json tsconfig.app.json tsconfig.server.json server.ts server-setup.ts ./
COPY --chown=hmcts:hmcts src/ ./src/
RUN corepack yarn build:ssr

FROM dependencies AS production-dependencies

# The full install applied patches. Its postinstall needs the development-only patch-package binary.
RUN npm pkg delete scripts.postinstall && corepack yarn workspaces focus --all --production

FROM hmctsprod.azurecr.io/base/node:24-alpine AS runtime

WORKDIR /opt/app
ENV NODE_ENV=production \
    PORT=4000

COPY --from=production-dependencies --chown=hmcts:hmcts /opt/app/node_modules ./node_modules
COPY --from=build --chown=hmcts:hmcts /opt/app/dist/opal-frontend ./dist/opal-frontend
COPY --chown=hmcts:hmcts config/ ./config/
# Jenkins generates the optional version file for /health. Local builds may omit it.
COPY --chown=hmcts:hmcts package.json version* ./

USER hmcts
EXPOSE 4000
CMD ["node", "dist/opal-frontend/server/main.js"]
