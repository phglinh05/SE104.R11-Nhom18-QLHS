# Bản demo chạy trọn trong một container: MySQL 8.4 + API + giao diện đã build.
# Dữ liệu mẫu được dựng sẵn khi build image nên mỗi lần container khởi động lại là về dữ liệu ban đầu.
# Không dùng cho dữ liệu thật.
FROM node:24-bookworm-slim AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:24-bookworm-slim AS server
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

FROM mysql:8.4.8
COPY --from=server /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY server/ server/
COPY --from=server /app/server/node_modules server/node_modules
COPY --from=client /app/client/dist client/dist
COPY server/demo/my.cnf /etc/mysql-demo.cnf
RUN mkdir /data && chown mysql:mysql /data
USER mysql
RUN bash server/demo/build-data.sh
ENV NODE_ENV=production PORT=10000 CLIENT_DIST=/app/client/dist
EXPOSE 10000
ENTRYPOINT ["bash", "server/demo/start.sh"]
CMD []
