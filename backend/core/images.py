"""
Versions WebP allégées des images, pour un public surtout mobile et à faible débit
(cahier des charges §8). Chaque image déposée est déclinée en deux largeurs ; l'original
reste disponible pour l'agrandissement.
"""

import logging
from io import BytesIO
from pathlib import PurePosixPath

from django.core.files.base import ContentFile
from drf_spectacular.utils import extend_schema_field
from PIL import Image, ImageOps
from rest_framework import serializers

journal = logging.getLogger(__name__)

# Vignette (listes, cartes) et grand format (page de détail).
LARGEURS = (480, 1200)
QUALITE = 80

# (modèle « app.Modele », champ image) : déclinés à l'enregistrement et par la commande generer_variantes.
CHAMPS = (
    ("actualites.Actualite", "image"),
    ("projets.Association", "logo"),
    ("projets.PhotoAssociation", "image"),
    ("boutique.Artiste", "photo"),
    ("boutique.Oeuvre", "pochette"),
    ("boutique.ProduitArtisanal", "photo"),
)


def chemin_variante(nom, largeur):
    chemin = PurePosixPath(nom)
    return str(PurePosixPath("variantes") / chemin.parent / f"{chemin.stem}-{largeur}.webp")


def generer_variantes(fichier, forcer=False):
    """Crée les versions WebP manquantes d'une image ; renvoie le nombre de fichiers créés."""
    if not fichier:
        return 0
    stockage = fichier.storage
    manquantes = [l for l in LARGEURS if forcer or not stockage.exists(chemin_variante(fichier.name, l))]
    if not manquantes:
        return 0
    try:
        with fichier.open("rb"), Image.open(fichier) as original:
            image = ImageOps.exif_transpose(original)
            image = image.convert("RGBA" if image.mode in ("RGBA", "LA", "P") else "RGB")
            for largeur in manquantes:
                copie = image.copy()
                copie.thumbnail((largeur, largeur * 4))
                tampon = BytesIO()
                copie.save(tampon, "WEBP", quality=QUALITE, method=6)
                chemin = chemin_variante(fichier.name, largeur)
                if stockage.exists(chemin):
                    stockage.delete(chemin)
                stockage.save(chemin, ContentFile(tampon.getvalue()))
    except (OSError, ValueError) as erreur:
        journal.warning("Variantes impossibles pour %s : %s", fichier.name, erreur)
        return 0
    return len(manquantes)


@extend_schema_field({
    "type": "object",
    "nullable": True,
    "properties": {str(largeur): {"type": "string", "format": "uri"} for largeur in LARGEURS},
})
class VariantesImageField(serializers.Field):
    """
    URL des versions WebP d'une image : {"480": …, "1200": …}, ou null sans image.
    À utiliser avec srcset côté front ; l'original reste dans le champ d'origine.
    """

    def __init__(self, **kwargs):
        kwargs["read_only"] = True
        super().__init__(**kwargs)

    def to_representation(self, fichier):
        if not fichier:
            return None
        requete = self.context.get("request")
        urls = {}
        for largeur in LARGEURS:
            url = fichier.storage.url(chemin_variante(fichier.name, largeur))
            urls[str(largeur)] = requete.build_absolute_uri(url) if requete else url
        return urls
