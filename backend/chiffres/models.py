from django.db import models

from core.models import Horodatage, PubliableQuerySet


class ChiffreCle(Horodatage):
    """Indicateur affiché sur le site (F1). Un chiffre n'est publié qu'avec sa source et sa date."""

    class Rubrique(models.TextChoices):
        ACCUEIL = "accueil", "Accueil"
        PLANTE = "plante", "Protéger la plante"
        SAVOIRS = "savoirs", "Protéger les savoirs"
        PLAIDOYER = "plaidoyer", "Plaidoyer"
        COMMUNAUTES = "communautes", "La voix des communautés"
        PROJETS = "projets", "Projets et associations"
        RAPPORTS = "rapports", "À propos › Rapports"
        BOUTIQUE = "boutique", "Boutique et artistes"

    class Prefixe(models.TextChoices):
        AUCUN = "", "Aucun"
        PLUS = "+", "+ (plus de)"
        ENVIRON = "≈", "≈ (environ)"

    class Illustration(models.TextChoices):
        AUCUNE = "", "Aucune"
        PIEDS = "pieds", "Pieds d'iboga"
        FERMES = "fermes", "Fermes"
        RUCHES = "ruches", "Ruches"
        VILLAGEOIS = "villageois", "Villageois formés"
        ACTIVITES = "activites", "Activités génératrices de revenus"
        VILLAGES = "villages", "Villages"
        GABONAIS = "gabonais", "Gabonais impactés"
        TEMPLES = "temples", "Temples"
        ENFANTS = "enfants", "Enfants et bourses"
        ASSOCIATIONS = "associations", "Associations"
        NAGOYA = "nagoya", "Protocole de Nagoya"
        VUES = "vues", "Vues et audience en ligne"
        BREVETS = "brevets", "Brevets et veille"
        PRATIQUANTS = "pratiquants", "Pratiquants et communautés"

    libelle = models.CharField("libellé", max_length=200, help_text="Ex. « Pieds d'iboga domestiqués ». Garder le libellé exact pour les chiffres de temples.")
    valeur = models.DecimalField("valeur", max_digits=14, decimal_places=2)
    prefixe = models.CharField("préfixe", max_length=1, choices=Prefixe.choices, blank=True, default=Prefixe.AUCUN)
    unite = models.CharField("unité", max_length=20, blank=True, help_text="Ex. « $ », « % », « M ».")
    complement = models.CharField("complément", max_length=200, blank=True, help_text="Ex. « dans 9 provinces », « +159,4 % en 3 ans ».")
    rubrique = models.CharField("rubrique", max_length=20, choices=Rubrique.choices)
    illustration = models.CharField(
        "illustration", max_length=20, choices=Illustration.choices, blank=True, default=Illustration.AUCUNE,
        help_text="Pictogramme rond affiché au-dessus du chiffre sur le site.",
    )
    source_libelle = models.CharField("source", max_length=200, help_text="Ex. « Rapport d'activité 2025–2026, p. 12 ».")
    source_url = models.URLField("lien vers la source", blank=True)
    date_source = models.DateField("date de la donnée")
    ordre = models.PositiveSmallIntegerField("ordre", default=0)
    publie = models.BooleanField("publié", default=False)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "chiffre clé"
        verbose_name_plural = "chiffres clés"
        ordering = ["rubrique", "ordre"]

    def __str__(self):
        return f"{self.libelle} : {self.prefixe}{self.valeur.normalize():f} {self.unite}".strip()
