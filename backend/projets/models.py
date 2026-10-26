from decimal import ROUND_HALF_UP, Decimal

from django.core.exceptions import ValidationError
from django.db import models

from core import validators as valider
from core.models import Domaine, Horodatage, Province, PubliableQuerySet, Rite

# Deux décimales ≈ 1 km : la carte publique ne montre jamais une position plus précise
# que le village, pour ne pas exposer les plantations au pillage (cahier des charges §7.1).
PRECISION_PUBLIQUE = Decimal("0.01")


class Association(Horodatage):
    """Association, temple ou site accompagné par BOTF : une fiche et un point sur la carte (F5)."""

    class TypeMarqueur(models.TextChoices):
        ASSOCIATION = "association", "Association"
        TEMPLE = "temple", "Temple"
        PLANTATION = "plantation", "Site de plantation"
        TOURNEE = "tournee", "Étape de la tournée nationale"

    nom = models.CharField("nom", max_length=200)
    slug = models.SlugField("identifiant", max_length=200, unique=True)
    logo = models.ImageField("logo", upload_to="associations/logos/", blank=True, validators=valider.IMAGE)
    type_marqueur = models.CharField("type", max_length=20, choices=TypeMarqueur.choices, default=TypeMarqueur.ASSOCIATION)
    presentation = models.TextField("présentation", blank=True)
    statut_juridique = models.CharField("statut juridique", max_length=120, blank=True)
    date_partenariat = models.DateField("début du partenariat", null=True, blank=True)

    # Facultative pour les fiches reprises de l'ancien site, dont la province reste à confirmer ;
    # obligatoire pour publier (voir clean).
    province = models.ForeignKey(
        Province, verbose_name="province", null=True, blank=True, on_delete=models.PROTECT, related_name="associations"
    )
    departement = models.CharField("département", max_length=120, blank=True)
    village = models.CharField("village", max_length=120, blank=True)
    latitude = models.DecimalField("latitude", max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField("longitude", max_digits=9, decimal_places=6, null=True, blank=True)

    rites = models.ManyToManyField(Rite, verbose_name="rites ou peuples", blank=True, related_name="associations")
    domaines = models.ManyToManyField(Domaine, verbose_name="domaines d'activité", blank=True, related_name="associations")

    pieds_plantes = models.PositiveIntegerField("pieds d'iboga plantés", null=True, blank=True)
    ruches = models.PositiveIntegerField("ruches", null=True, blank=True)
    beneficiaires = models.PositiveIntegerField("bénéficiaires", null=True, blank=True)
    activites_generatrices = models.PositiveIntegerField("activités génératrices de revenus", null=True, blank=True)

    referent = models.CharField("référent", max_length=150, blank=True)
    contact_email = models.EmailField("e-mail de contact", blank=True)
    contact_telephone = models.CharField("téléphone de contact", max_length=40, blank=True)
    contact_public = models.BooleanField(
        "afficher le contact", default=False, help_text="Cocher uniquement avec l'accord écrit de l'association."
    )
    site_web = models.URLField("site web", blank=True)

    publie = models.BooleanField("publié", default=False)
    ordre = models.PositiveSmallIntegerField("ordre", default=0)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "association ou site"
        verbose_name_plural = "associations et sites"
        ordering = ["ordre", "nom"]

    def __str__(self):
        return self.nom

    def clean(self):
        if self.publie and self.province_id is None:
            raise ValidationError({"province": "Indiquer la province avant de publier la fiche."})

    @property
    def a_une_position(self):
        return self.latitude is not None and self.longitude is not None

    def position_publique(self):
        """(longitude, latitude) arrondies à l'échelle du village, ou None."""
        if not self.a_une_position:
            return None
        return (
            float(self.longitude.quantize(PRECISION_PUBLIQUE, rounding=ROUND_HALF_UP)),
            float(self.latitude.quantize(PRECISION_PUBLIQUE, rounding=ROUND_HALF_UP)),
        )


class PhotoAssociation(models.Model):
    association = models.ForeignKey(Association, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField("image", upload_to="associations/photos/", validators=valider.IMAGE)
    legende = models.CharField("légende", max_length=250, blank=True)
    texte_alternatif = models.CharField("texte alternatif", max_length=250, help_text="Description de l'image pour les lecteurs d'écran.")
    credit = models.CharField("crédit", max_length=150, blank=True)
    autorisation_obtenue = models.BooleanField(
        "autorisation obtenue", default=False, help_text="Accord des personnes photographiées ; une photo sans accord n'est jamais affichée."
    )
    ordre = models.PositiveSmallIntegerField("ordre", default=0)

    class Meta:
        verbose_name = "photo"
        ordering = ["ordre"]

    def __str__(self):
        return self.legende or self.texte_alternatif
