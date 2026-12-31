FROM mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199
WORKDIR /runner
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit
COPY *.ts ./
RUN chmod 0644 package.json package-lock.json *.ts
USER pwuser
ENTRYPOINT ["node", "--experimental-strip-types", "runner.ts"]
