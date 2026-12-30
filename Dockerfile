FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
WORKDIR /app
COPY src/server.mjs ./
COPY public/ ./public/
USER node
EXPOSE 4783
CMD ["node","server.mjs"]
