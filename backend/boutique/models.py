import uuid
from datetime import timedelta

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.storage import storages
from django.db import models
from django.utils import timezone

from core import validators as valider
from core.models import Horodatage, PubliableQuerySet, Rite


def stockage_prive():
    """Les fichiers vendus ne sont jamais servis publiquement : seul le lien de téléchargement d'un achat payé y donne accès."""
    return storages["prive"]


class Artiste(Horodatage):
    """Artiste produit ou soutenu par BOTF : une fiche par artiste (F11)."""

    class Genre(models.TextChoices):
        TRADITIONNEL = "traditionnel", "Musique traditionnelle"
        CONTEMPORAIN = "contemporain", "Musique contemporaine"

    nom = models.CharField("nom", max_length=150, help_text="Tel que l'artiste souhaite être nommé.")
    slug = models.SlugField("identifiant", max_length=150, unique=True)
    genre = models.CharField("genre", max_length=15, choices=Genre.choices, default=Genre.TRADITIONNEL)
    instrument = models.CharField("instrument", max_length=150, blank=True, help_text="Ex. harpe sacrée (ngombi), mugongo.")
    rite = models.ForeignKey(Rite, verbose_name="rite", null=True, blank=True, on_delete=models.PROTECT, related_name="artistes")
    biographie = models.TextField("présentation", blank=True)
    photo = models.ImageField("photo", upload_to="boutique/artistes/", blank=True, validators=valider.IMAGE)
    publie = models.BooleanField("publié", default=False)
    ordre = models.PositiveSmallIntegerField("ordre", default=0)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "artiste"
        ordering = ["ordre", "nom"]

    def __str__(self):
        return self.nom


class Oeuvre(Horodatage):
    """Album ou titre en vente au téléchargement. Les recettes reviennent entièrement à l'artiste."""

    class Type(models.TextChoices):
        ALBUM = "album", "Album"
        TITRE = "titre", "Titre"

    artiste = models.ForeignKey(Artiste, verbose_name="artiste", on_delete=models.PROTECT, related_name="oeuvres")
    titre = models.CharField("titre", max_length=250)
    slug = models.SlugField("identifiant", max_length=250, unique=True)
    type = models.CharField("type", max_length=10, choices=Type.choices, default=Type.ALBUM)
    description = models.TextField("présentation", blank=True)
    pochette = models.ImageField("pochette", upload_to="boutique/pochettes/", blank=True, validators=valider.IMAGE)
    prix = models.DecimalField("prix (€)", max_digits=6, decimal_places=2, null=True, blank=True)
    extrait = models.FileField("extrait à écouter", upload_to="boutique/extraits/", blank=True, validators=valider.AUDIO, help_text="Environ 30 secondes, en MP3.")
    fichier = models.FileField(
        "fichier vendu", upload_to="boutique/oeuvres/", storage=stockage_prive, blank=True, validators=valider.MUSIQUE_VENDUE,
        help_text="MP3 pour un titre, ZIP des morceaux pour un album. Jamais visible publiquement.",
    )
    production = models.CharField("production", max_length=250, blank=True, help_text="Ex. Ozavino Production Studio, GStore Media.")
    annee = models.PositiveSmallIntegerField("année de sortie", null=True, blank=True)
    lien_gstore = models.URLField(
        "lien GStore Media (FCFA)", blank=True, max_length=500, help_text="Achat au tarif solidaire depuis le Gabon."
    )
    lien_achat = models.URLField(
        "autre lien d'achat", blank=True, max_length=500,
        help_text="Boutique externe (ancien site, plateforme de l'artiste) tant que le paiement en ligne du site n'est pas ouvert.",
    )
    publie = models.BooleanField("publié", default=False)
    ordre = models.PositiveSmallIntegerField("ordre", default=0)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "œuvre"
        verbose_name_plural = "œuvres"
        ordering = ["ordre", "-annee", "titre"]

    def __str__(self):
        return f"{self.titre} – {self.artiste}"

    def clean(self):
        if not self.publie:
            return
        erreurs = {}
        # Une œuvre vendue ailleurs (GStore, autre boutique) peut être publiée sans le fichier ni le prix du site.
        if not (self.lien_gstore or self.lien_achat):
            if not self.prix:
                erreurs["prix"] = "Indiquer le prix, ou un lien d'achat externe, avant de publier."
            if not self.fichier:
                erreurs["fichier"] = "Le fichier vendu est obligatoire pour publier sans lien externe : sans lui, l'acheteur ne recevrait rien."
        if not self.pochette:
            erreurs["pochette"] = "La pochette est obligatoire pour publier."
        if erreurs:
            raise ValidationError(erreurs)

    @property
    def en_vente(self):
        return bool(self.publie and self.prix and self.fichier)


class Piste(models.Model):
    oeuvre = models.ForeignKey(Oeuvre, verbose_name="œuvre", on_delete=models.CASCADE, related_name="pistes")
    numero = models.PositiveSmallIntegerField("n°")
    titre = models.CharField("titre", max_length=250)
    duree = models.DurationField("durée", null=True, blank=True, help_text="Ex. 00:04:32")

    class Meta:
        verbose_name = "morceau"
        verbose_name_plural = "morceaux"
        ordering = ["numero"]
        constraints = [models.UniqueConstraint(fields=("oeuvre", "numero"), name="piste_numero_unique")]

    def __str__(self):
        return f"{self.numero}. {self.titre}"


class Achat(Horodatage):
    """Achat d'une œuvre via Stripe Checkout. Le lien de téléchargement n'est valable qu'une fois le paiement confirmé par Stripe."""

    class Statut(models.TextChoices):
        EN_ATTENTE = "en_attente", "En attente de paiement"
        PAYE = "paye", "Payé"
        ABANDONNE = "abandonne", "Paiement abandonné"
        REMBOURSE = "rembourse", "Remboursé"
        # L'acheteur conteste le paiement auprès de sa banque : accès suspendu jusqu'à la décision.
        LITIGE = "litige", "Paiement contesté"

    oeuvre = models.ForeignKey(Oeuvre, verbose_name="œuvre", on_delete=models.PROTECT, related_name="achats")
    montant = models.DecimalField("montant (€)", max_digits=6, decimal_places=2, help_text="Prix au moment de l'achat.")
    devise = models.CharField("devise", max_length=3, default="eur")
    statut = models.CharField("statut", max_length=12, choices=Statut.choices, default=Statut.EN_ATTENTE)

    nom = models.CharField("nom", max_length=150, blank=True)
    email = models.EmailField("e-mail")
    newsletter = models.BooleanField("accepte la newsletter", default=False)
    langue = models.CharField("langue", max_length=2, default="fr")
    # Contenu numérique livré immédiatement : l'acheteur doit renoncer expressément au droit de rétractation.
    renonciation_retractation_le = models.DateTimeField("renonciation au droit de rétractation le")

    stripe_session_id = models.CharField("session Stripe", max_length=255, unique=True, null=True, blank=True)
    stripe_payment_intent = models.CharField("paiement Stripe", max_length=255, blank=True, db_index=True)
    paye_le = models.DateTimeField("payé le", null=True, blank=True)

    jeton = models.UUIDField("jeton de téléchargement", default=uuid.uuid4, unique=True, editable=False)
    telechargements = models.PositiveSmallIntegerField("téléchargements", default=0)
    lien_envoye_le = models.DateTimeField("lien envoyé le", null=True, blank=True)
    lien_renouvele_le = models.DateTimeField("lien renouvelé le", null=True, blank=True, help_text="Le délai de validité repart de cette date.")

    class Meta:
        verbose_name = "achat"
        ordering = ["-cree_le"]

    def __str__(self):
        return f"{self.oeuvre} – {self.email}"

    @property
    def montant_centimes(self):
        return int(self.montant * 100)

    @property
    def expire_le(self):
        depart = self.lien_renouvele_le or self.paye_le
        return depart + timedelta(days=settings.BOUTIQUE_LIEN_JOURS) if depart else None

    @property
    def telechargements_restants(self):
        return max(settings.BOUTIQUE_TELECHARGEMENTS_MAX - self.telechargements, 0)

    def telechargeable(self):
        return (
            self.statut == self.Statut.PAYE
            and self.expire_le is not None
            and timezone.now() < self.expire_le
            and self.telechargements_restants > 0
        )


class ProduitArtisanal(Horodatage):
    """Produit artisanal (pagne, etc.) présenté en galerie ; le prix et la vente viendront plus tard."""

    nom = models.CharField("nom", max_length=200)
    slug = models.SlugField("identifiant", max_length=200, unique=True)
    description = models.TextField("présentation", blank=True)
    photo = models.ImageField("photo", upload_to="boutique/artisanat/", validators=valider.IMAGE)
    texte_alternatif = models.CharField("texte alternatif", max_length=250, blank=True)
    artisan = models.CharField("artisane ou artisan", max_length=200, blank=True)
    prix = models.DecimalField("prix (€)", max_digits=7, decimal_places=2, null=True, blank=True)
    disponible = models.BooleanField(
        "disponible à la vente", default=False, help_text="Tant que la case est décochée, le site affiche « Bientôt disponible »."
    )
    lien_achat = models.URLField("lien d'achat", blank=True, max_length=500)
    publie = models.BooleanField("publié", default=False)
    ordre = models.PositiveSmallIntegerField("ordre", default=0)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "produit artisanal"
        verbose_name_plural = "produits artisanaux"
        ordering = ["ordre", "nom"]

    def __str__(self):
        return self.nom

    def clean(self):
        if self.disponible and not (self.prix and self.lien_achat):
            raise ValidationError({"disponible": "Indiquer le prix et le lien d'achat avant d'ouvrir la vente."})
