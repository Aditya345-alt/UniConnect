import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

async function startLocalPostgres() {
  const dataDir = path.resolve(process.cwd(), ".pgdata");
  const port = parseInt(process.env.PG_LOCAL_PORT || "5432", 10);

  const db = new PGlite(dataDir);
  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    host: "127.0.0.1",
    port,
    maxConnections: 25,
  });

  await server.start();
  console.log(`🐘 Local PostgreSQL (PGlite) listening on 127.0.0.1:${port} (data: ${dataDir})`);

  const shutdown = async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startLocalPostgres().catch((err) => {
  console.error("Failed to start local PostgreSQL:", err);
  process.exit(1);
});

