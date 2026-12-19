# Production image: builds the student and admin sites, then runs the Express
# server, which serves the API and both built sites from one process.
#   docker build -t examprep .
#   docker run -p 5000:5000 --env-file .env.production examprep

FROM public.ecr.aws/docker/library/node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM public.ecr.aws/docker/library/node:22-slim
ENV NODE_ENV=production PORT=5000
WORKDIR /app
COPY server/package.json server/package-lock.json ./server/
RUN npm ci --omit=dev --prefix server && npm cache clean --force
COPY server ./server
COPY shared ./shared
COPY public ./public
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-admin ./dist-admin
# Keep the bundled question bank; other server/data files are local dev storage
# (production keeps users, attempts and discussions in MongoDB via MONGODB_URI)
RUN find server/data -name '*.json' ! -name questions.json -delete && chown -R node:node /app
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/server.js"]
