FROM node:24.15.0-bookworm-slim AS web-build
WORKDIR /build
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/runner/package.json apps/runner/package.json
RUN npm ci

COPY apps/web/ apps/web/
COPY packages/runner-protocol/ packages/runner-protocol/
COPY NOTICE ./
COPY licenses/ licenses/
COPY content/planned-courses.json content/levels.json content/
COPY content/courses/ content/courses/
COPY content/tracks/ content/tracks/
COPY content/articles/ content/articles/
COPY content/schemas/ content/schemas/
COPY tools/content/*.mjs tools/content/*.ts tools/content/
COPY tools/deployment/ tools/deployment/
ARG VITE_RUNNER_ORIGIN
ARG VITE_ANALYTICS_SRC
ARG VITE_ANALYTICS_ID
RUN test -n "$VITE_RUNNER_ORIGIN" && npm run build --workspace apps/web

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS publish
# The pinned SDK is available as a Microsoft Linux archive, but has no image tag.
ADD https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.303/dotnet-sdk-10.0.303-linux-x64.tar.gz /tmp/dotnet-sdk.tar.gz
RUN echo '538df11ceb9d86bdda061bab6ede3d1f6d46bb9ba087ae905643f3d456afe982949d1b952bceb305a5d22d2d6e69cc0e5100216ffcc709aaa86e867f2d9cdf9a  /tmp/dotnet-sdk.tar.gz' | sha512sum --check \
    && mkdir -p /opt/dotnet \
    && tar -xzf /tmp/dotnet-sdk.tar.gz -C /opt/dotnet \
    && rm /tmp/dotnet-sdk.tar.gz
ENV DOTNET_ROOT=/opt/dotnet \
    PATH=/opt/dotnet:$PATH
WORKDIR /build
COPY global.json Directory.Build.props ./
COPY src/RDLearn.Api/RDLearn.Api.csproj src/RDLearn.Api/
RUN dotnet restore src/RDLearn.Api/RDLearn.Api.csproj

COPY src/RDLearn.Api/ src/RDLearn.Api/
COPY --from=web-build /build/apps/web/dist/ apps/web/dist/
RUN dotnet publish src/RDLearn.Api/RDLearn.Api.csproj --no-restore --configuration Release --output /publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ARG VITE_RUNNER_ORIGIN
ARG VITE_ANALYTICS_SRC
ARG VITE_ANALYTICS_ID
ENV ASPNETCORE_HTTP_PORTS=10000 \
    VITE_RUNNER_ORIGIN=$VITE_RUNNER_ORIGIN \
    VITE_ANALYTICS_SRC=$VITE_ANALYTICS_SRC \
    VITE_ANALYTICS_ID=$VITE_ANALYTICS_ID
EXPOSE 10000
COPY --from=publish /publish/ ./
USER $APP_UID
ENTRYPOINT ["dotnet", "RDLearn.Api.dll"]
