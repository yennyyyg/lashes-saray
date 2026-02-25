import "dotenv/config";
import http from "http";
import { google } from "googleapis";

const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;

if (!clientId || !clientSecret || !redirectUri) {
  throw new Error(
    "Missing GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET / GOOGLE_OAUTH_REDIRECT_URI in .env"
  );
}

const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

const SCOPES = [
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.events",
];

function getAuthUrl() {
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // fuerza refresh_token la 1ra vez (y si ya autorizaste antes)
    scope: SCOPES,
  });
}

async function exchangeCode(code: string) {
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

async function main() {
  const url = getAuthUrl();

  console.log("\n1) Abre este link en tu navegador e inicia sesión con el CORREO DEL PROYECTO:\n");
  console.log(url);
  console.log("\n2) Acepta permisos. Serás redirigida a http://localhost:5555/oauth2callback\n");

  const server = http.createServer(async (req, res) => {
    try {
      if (!req.url) return;
      const u = new URL(req.url, "http://localhost:5555");
      if (u.pathname !== "/oauth2callback") return;

      const code = u.searchParams.get("code");
      if (!code) {
        res.statusCode = 400;
        res.end("Missing ?code");
        return;
      }

      const tokens = await exchangeCode(code);

      res.statusCode = 200;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end(
        "✅ Listo. Revisa tu terminal: ahí quedó el refresh_token.\nPuedes cerrar esta pestaña."
      );

      console.log("\n✅ TOKENS OBTENIDOS:\n");
      console.log(tokens);

      if (!tokens.refresh_token) {
        console.log(
          "\n⚠️ No llegó refresh_token. Solución: ve a https://myaccount.google.com/permissions y revoca acceso. Luego corre el script otra vez.\n"
        );
      } else {
        console.log("\n✅ REFRESH TOKEN (guárdalo en .env):\n");
        console.log(`GOOGLE_REFRESH_TOKEN="${tokens.refresh_token}"\n`);
      }

      server.close();
    } catch (e) {
      console.error("Error en callback:", e);
      res.statusCode = 500;
      res.end("Error. Revisa consola.");
      server.close();
    }
  });

  server.listen(5555, () => {
    console.log("Servidor OAuth escuchando en http://localhost:5555 ...");
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});