from django.conf import settings


def ip_client(request):
    """
    Adresse IP réelle du visiteur, pour les limites anti-abus et le blocage des connexions.

    Derrière NUM_PROXIES serveurs intermédiaires, on prend l'adresse ajoutée par le dernier
    serveur de confiance dans X-Forwarded-For : celles placées plus à gauche peuvent être
    inventées par le visiteur. Même règle que les limites de Django REST framework.
    """
    if settings.NUM_PROXIES:
        adresses = [a.strip() for a in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",") if a.strip()]
        if adresses:
            return adresses[-min(settings.NUM_PROXIES, len(adresses))]
    return request.META.get("REMOTE_ADDR", "")
