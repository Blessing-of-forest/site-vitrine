// Serveur de production du site (Cloud Run, ou tout hébergement sans Nginx devant).
//
// Il joue le rôle de Nginx : il sert le site (rendu serveur React Router) et relaie vers Django
// les adresses de l'API, de l'admin de secours et de leurs fichiers. Le site et l'API restent ainsi
// sous la même adresse, ce dont dépendent le cookie de session et le jeton CSRF de /gestion et de
// l'espace membre.
//
// Variables :
//   PORT          port d'écoute (Cloud Run le fixe, 8080 par défaut)
//   API_URL       adresse interne de Django (dans le même service Cloud Run : http://127.0.0.1:8000)
//   ADMIN_URL     adresse de l'admin Django de secours, la même que côté Django (ex. gestion-botf-7k2/)
//   PROXY_HOPS    serveurs intermédiaires devant ce serveur (1 sur Cloud Run : le front de Google)
//   MEDIA_DIR     démo figée seulement : dossier des médias, servis directement sous /media

import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

import { createRequestHandler } from "@react-router/express";
import compression from "compression";
import express from "express";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const API = (process.env.API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
const ADMIN = `/${(process.env.ADMIN_URL ?? "").replace(/^\/+|\/+$/g, "")}`;
const PORT = Number(process.env.PORT ?? 8080);
const MEDIA_DIR = process.env.MEDIA_DIR ?? "";

// Adresses servies par Django. « /static » : fichiers de l'admin et de la documentation de l'API.
const VERS_DJANGO = ["/api", "/media", "/static", ...(ADMIN !== "/" ? [ADMIN] : [])];

// En-têtes propres à une connexion, à ne pas retransmettre (RFC 9110).
const SAUT = new Set(["connection", "keep-alive", "proxy-connection", "transfer-encoding", "te", "trailer", "upgrade", "host", "content-length"]);

const app = express();
app.disable("x-powered-by");
// req.ip et req.protocol lus dans les en-têtes posés par le front de Google, et seulement par lui.
app.set("trust proxy", Number(process.env.PROXY_HOPS ?? 1));

async function relayer(req, res) {
  try {
    const entetes = {};
    for (const [nom, valeur] of Object.entries(req.headers)) {
      if (!SAUT.has(nom) && !nom.startsWith("x-forwarded-") && valeur !== undefined) entetes[nom] = Array.isArray(valeur) ? valeur.join(", ") : valeur;
    }
    // Django ne fait confiance qu'à la dernière adresse (NUM_PROXIES=1) : celle du visiteur, vue par ce serveur.
    entetes["x-forwarded-for"] = req.ip;
    entetes["x-forwarded-proto"] = req.protocol;
    entetes["x-forwarded-host"] = req.get("host") ?? "";

    // Corps lu en entier puis envoyé avec sa longueur : signature des webhooks Stripe intacte,
    // et Django exige la longueur du corps.
    let corps;
    if (!["GET", "HEAD"].includes(req.method)) {
      const morceaux = [];
      for await (const morceau of req) morceaux.push(morceau);
      corps = Buffer.concat(morceaux);
    }

    const reponse = await fetch(`${API}${req.originalUrl}`, { method: req.method, headers: entetes, body: corps, redirect: "manual" });
    res.status(reponse.status);
    reponse.headers.forEach((valeur, nom) => {
      if (!SAUT.has(nom) && nom !== "set-cookie" && nom !== "content-encoding") res.setHeader(nom, valeur);
    });
    const cookies = reponse.headers.getSetCookie?.() ?? [];
    if (cookies.length) res.setHeader("set-cookie", cookies);

    if (req.method === "HEAD" || !reponse.body) return res.end();
    // fetch décompresse la réponse : la longueur annoncée par Django ne vaut plus.
    res.removeHeader("content-length");
    const type = reponse.headers.get("content-type") ?? "";
    if (type.includes("json")) {
      // Liens absolus construits par Django avec son adresse interne : rendus relatifs au site.
      const texte = (await reponse.text()).replaceAll(API, "").replaceAll(API.replace(/^http:/, "https:"), "");
      return res.end(texte);
    }
    Readable.fromWeb(reponse.body).pipe(res);
  } catch (erreur) {
    console.error("Relais vers Django impossible :", req.method, req.originalUrl, erreur?.cause?.code ?? erreur?.message);
    if (!res.headersSent) res.status(502).type("text/plain").send("Service momentanément indisponible.");
    else res.end();
  }
}

// Démo figée : médias sur le disque du conteneur, servis ici comme Nginx le ferait (Django ne les sert pas hors DEBUG).
if (MEDIA_DIR) {
  app.use(
    "/media",
    express.static(MEDIA_DIR, { maxAge: "1d", fallthrough: false, setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff") }),
  );
}

for (const prefixe of VERS_DJANGO) app.use(prefixe, relayer);

app.use(compression());
// Fichiers produits par le build : noms avec empreinte, gardés un an par les navigateurs.
app.use("/assets", express.static(path.join(ICI, "build/client/assets"), { immutable: true, maxAge: "1y" }));
app.use(express.static(path.join(ICI, "build/client"), { maxAge: "1h" }));
app.use(createRequestHandler({ build: await import("./build/server/index.js"), mode: "production" }));

const serveur = app.listen(PORT, () => console.log(`Site sur le port ${PORT}, API relayée vers ${API}`));
// Cloud Run envoie SIGTERM avant d'arrêter une instance : terminer les requêtes en cours.
process.on("SIGTERM", () => serveur.close(() => process.exit(0)));
