from django.db import models

from core import validators as valider
from core.models import Horodatage, PubliableQuerySet, Theme


class Document(Horodatage):
    """Document téléchargeable de la bibliothèque (F8)."""

    class Categorie(models.TextChoices):
        RAPPORT = "rapport", "Rapport d'activité"
        ETUDE = "etude", "Étude ou rapport de recherche"
        GUIDE = "guide", "Guide ou boîte à outils"
        CADRE_JURIDIQUE = "cadre_juridique", "Cadre juridique"
        POSITION = "position", "Note ou document de position"
        CHARTE = "charte", "Charte d'engagement"
        KIT_MEDIA = "kit_media", "Kit média"

    class Langue(models.TextChoices):
        FR = "fr", "Français"
        EN = "en", "Anglais"
        ES = "es", "Espagnol"
        MULTI = "multi", "Plusieurs langues"

    titre = models.CharField("titre", max_length=250)
    slug = models.SlugField("identifiant", max_length=250, unique=True)
    resume = models.TextField("résumé", blank=True)
    fichier = models.FileField("fichier PDF", upload_to="documents/%Y/", validators=valider.PDF)
    categorie = models.CharField("catégorie", max_length=20, choices=Categorie.choices)
    annee = models.PositiveSmallIntegerField("année")
    langue = models.CharField("langue du document", max_length=5, choices=Langue.choices, default=Langue.FR)
    themes = models.ManyToManyField(Theme, verbose_name="thèmes", blank=True, related_name="documents")
    publie = models.BooleanField("publié", default=False)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "document"
        ordering = ["-annee", "titre"]

    def __str__(self):
        return f"{self.titre} ({self.annee})"
