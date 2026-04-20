import { Hono } from "hono";
import { cors } from "hono/cors";
import antennaModelDetailRoute from "./routes/antenna-model-details";
import antennaPatternRoute from "./routes/antenna-patterns";
import chatRoute from "./routes/chat";
import health from "./routes/health";
import modelsRoute from "./routes/models";
import sitesRoute from "./routes/sites";
import users from "./routes/users";

const app = new Hono();

app.use(
  "/*",
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
);

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- used via typeof for AppType export
const routes = app
  .route("/health", health)
  .route("/users", users)
  .route("/antenna-patterns", antennaPatternRoute)
  .route("/antenna-model-details", antennaModelDetailRoute)
  .route("/sites", sitesRoute)
  .route("/models", modelsRoute)
  .route("/chat", chatRoute);

export default {
  port: 3001,
  fetch: app.fetch,
  idleTimeout: 120,
};

export type AppType = typeof routes;
