import assert from "node:assert/strict";
import { listServices } from "./src/services.ts";

assert.deepEqual(listServices("docker-compose.yml").map((s) => ({ name: s.name, image: s.image, restart: s.restart, ports: s.ports })), [
  { name: "db", image: "postgres:17", restart: "always", ports: ["5432:5432"] },
  { name: "web", image: "shop/web:2.4", restart: "unless-stopped", ports: ["8080:80"] },
  { name: "worker", image: "shop/worker:2.4", restart: "unless-stopped", ports: [] },
]);
