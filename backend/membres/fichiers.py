from pathlib import Path

from django.http import FileResponse, HttpResponseRedirect
from django.utils.text import slugify


def servir_fichier_prive(fichier, nom):
    """
    Délivre un fichier du stockage privé, après contrôle des droits par l'appelant. En production (bucket privé),
    redirige vers une adresse signée valable quelques minutes ; en local, envoie le fichier.
    """
    nom = f"{slugify(nom)[:80] or 'document'}{Path(fichier.name).suffix}"
    if getattr(fichier.storage, "querystring_auth", False):
        return HttpResponseRedirect(fichier.storage.url(fichier.name, parameters={"response_disposition": f'attachment; filename="{nom}"'}))
    reponse = FileResponse(fichier.open("rb"), as_attachment=True, filename=nom)
    reponse["Cache-Control"] = "private, no-store"
    return reponse
