import { createServer } from "node:http";
import privateJwk from "./access-key.json" with { type: "json" };

const { kty, n, e, kid, alg } = privateJwk;
const body = JSON.stringify({ keys: [{ kty, n, e, kid, alg }] });
const port = Number(process.env.ACCESS_CERTS_PORT);

createServer((request, response) => {
  if (request.url !== "/cdn-cgi/access/certs") return response.writeHead(404).end();
  response.writeHead(200, { "content-type": "application/json" }).end(body);
}).listen(port, "127.0.0.1");
