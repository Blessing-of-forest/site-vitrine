from django.middleware.gzip import GZipMiddleware
from django.utils.cache import patch_cache_control, patch_vary_headers

# Réponses qui contiennent un secret (lien de téléchargement) ou un fichier déjà compressé :
# jamais mises en cache ni compressées (attaque BREACH sur une réponse compressée).
# L'API de gestion (équipe connectée) n'est jamais mise en cache ni compressée non plus.
PRIVES = ("/api/boutique/achats/", "/api/boutique/telechargement/", "/api/stripe/", "/api/gestion/")


def api_publique(request):
    return request.path.startswith("/api/") and not request.path.startswith(PRIVES)


class CompressionAPI(GZipMiddleware):
    """Compresse le JSON public de l'API (souvent 5 à 10 fois plus léger), jamais l'admin."""

    def process_response(self, request, response):
        if not api_publique(request):
            return response
        return super().process_response(request, response)


class CachePublicAPI:
    """
    Les contenus publics changent peu : le navigateur ou le serveur intermédiaire les garde
    5 minutes, puis les revalide (ETag) sans retélécharger ce qui n'a pas changé.
    """

    DUREE = 300

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith(PRIVES):
            patch_cache_control(response, private=True, no_store=True)
        elif (
            api_publique(request)
            and request.method in ("GET", "HEAD")
            and response.status_code == 200
            and not request.user.is_authenticated
            and not response.has_header("Cache-Control")
        ):
            patch_cache_control(response, public=True, max_age=self.DUREE, stale_while_revalidate=self.DUREE * 2)
            patch_vary_headers(response, ("Accept-Language",))
        return response


def politique(**directives):
    return "; ".join(f"{nom.replace('_', '-')} {valeur}" for nom, valeur in directives.items())


MEDIAS = "'self' https://storage.googleapis.com"
# Pages HTML servies par Django (admin, documentation) : aucun script en ligne ni venu d'ailleurs ;
# les styles en ligne restent permis, l'admin en utilise.
CSP_HTML = {
    "default_src": "'self'",
    "script_src": "'self'",
    "style_src": "'self' 'unsafe-inline'",
    "img_src": f"{MEDIAS} data:",
    "media_src": MEDIAS,
    "object_src": "'none'",
    "base_uri": "'self'",
    "form_action": "'self'",
    "frame_ancestors": "'none'",
}
# La documentation de l'API charge Swagger UI depuis jsDelivr (version figée dans les réglages).
CDN_DOCS = "https://cdn.jsdelivr.net"
CSP_DOCS = {
    **CSP_HTML,
    "script_src": f"'self' {CDN_DOCS}",
    "style_src": f"'self' 'unsafe-inline' {CDN_DOCS}",
    "img_src": f"{MEDIAS} data: {CDN_DOCS}",
}
# Réponses JSON et fichiers : rien à exécuter ni à intégrer dans une autre page.
CSP_DONNEES = {"default_src": "'none'", "frame_ancestors": "'none'", "base_uri": "'none'", "form_action": "'none'"}


class PolitiqueContenu:
    """
    En-tête Content-Security-Policy : si un contenu piégé arrivait jusqu'à une page (texte saisi dans
    l'admin, fichier déposé), le navigateur refuserait d'y exécuter un script.
    """

    def __init__(self, get_response):
        self.get_response = get_response
        self.html, self.docs, self.donnees = politique(**CSP_HTML), politique(**CSP_DOCS), politique(**CSP_DONNEES)

    def __call__(self, request):
        response = self.get_response(request)
        if response.has_header("Content-Security-Policy"):
            return response
        if not response.get("Content-Type", "").startswith("text/html"):
            response["Content-Security-Policy"] = self.donnees
        elif request.path.startswith("/api/docs/"):
            response["Content-Security-Policy"] = self.docs
        else:
            response["Content-Security-Policy"] = self.html
        return response
