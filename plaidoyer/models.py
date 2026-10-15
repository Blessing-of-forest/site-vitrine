from django.db import models

from core.models import Horodatage, PubliableQuerySet, Theme


class Jalon(Horodatage):
    """Étape datée du plaidoyer, affichée sur la frise (F3) et liée à sa preuve."""

    class Statut(models.TextChoices):
        ATTEINT = "atteint", "Atteint"
        EN_COURS = "en_cours", "En cours"
        A_OBTENIR = "a_obtenir", "Reste à obtenir"

    class Precision(models.TextChoices):
        JOUR = "jour", "Jour exact"
        MOIS = "mois", "Mois"
        ANNEE = "annee", "Année"

    titre = models.CharField("titre", max_length=250)
    description = models.TextField("description", blank=True)
    date_jalon = models.DateField("date", help_text="Pour une période (ex. juillet–août 2026), indiquer le début et choisir la précision « mois ».")
    precision_date = models.CharField("précision de la date", max_length=10, choices=Precision.choices, default=Precision.JOUR)
    libelle_date = models.CharField("date affichée", max_length=60, blank=True, help_text="Facultatif : remplace l'affichage calculé, ex. « juillet–août 2026 ».")
    statut = models.CharField("statut", max_length=20, choices=Statut.choices, default=Statut.ATTEINT)
    document = models.ForeignKey(
        "ressources.Document", verbose_name="document lié", null=True, blank=True, on_delete=models.SET_NULL, related_name="jalons"
    )
    actualite = models.ForeignKey(
        "actualites.Actualite", verbose_name="actualité liée", null=True, blank=True, on_delete=models.SET_NULL, related_name="jalons"
    )
    themes = models.ManyToManyField(Theme, verbose_name="thèmes", blank=True, related_name="jalons")
    publie = models.BooleanField("publié", default=False)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "jalon du plaidoyer"
        verbose_name_plural = "jalons du plaidoyer"
        ordering = ["date_jalon"]

    def __str__(self):
        return f"{self.date_jalon:%Y-%m-%d} — {self.titre}"
