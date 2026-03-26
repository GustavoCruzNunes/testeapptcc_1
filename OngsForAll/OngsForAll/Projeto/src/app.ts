import "dotenv/config";
import fastify from "fastify";
import formBody from "@fastify/formbody";
import initViewEngine from "./config/view";
import fastifyStatic from "@fastify/static";
import fastifyCookie from "@fastify/cookie";
import fastifySession from "@fastify/session";
import path from "path";

import { registerAllRoutes } from "./routes/allRoutes";

const host = "0.0.0.0";
const port = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === "production";

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET must be set and have at least 32 chars");
}

const server = fastify({
  logger: true,
});

server.register(formBody);

server.register(fastifyCookie);
server.register(fastifySession, {
  secret: sessionSecret,
  cookie: {
    secure: isProd,
    httpOnly: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24,
    path: "/",
  },
  saveUninitialized: false,
});

server.register(fastifyStatic, {
  root: path.join(__dirname, "..", "public"),
  prefix: "/public/",
});

initViewEngine(server);
registerAllRoutes(server);

server.setErrorHandler((error, request, reply) => {
  request.log.error(error);

  if (isProd) {
    reply.status(500).send({ message: "Erro interno no servidor" });
  } else {
    reply.status(500).send({ message: "Erro no servidor", error: error.message });
  }
});

server.listen({ port, host }, (err) => {
  if (err) {
    server.log.error(err);
    process.exit(1);
  }
  console.log(`Servidor rodando na porta ${port}`);
});