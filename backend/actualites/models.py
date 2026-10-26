from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from core import validators as valider
from core.models import Horodatage, PubliableQuerySet, Theme


class ActualiteQuerySet(PubliableQuerySet):
    def a_venir(self):
        """Événements dont la fin (ou le début, sans date de fin) n'est pas encore passée."""
        maintenant = timezone.now()
        return self.filter(type=Actualite.Type.EVENEMENT).filter(
            models.Q(date_fin__gte=maintenant) | models.Q(date_fin__isnull=True, date_debut__gte=maintenant)
        )


class Actualite(Horodatage):
    """Entrée de l'espace Actualités (F10) : presse, événement, production ou actualité BOTF."""

    class Type(models.TextChoices):
        PRESSE = "presse", "Revue de presse"
        EVENEMENT = "evenement", "Événement"
        PRODUCTION = "production", "Production BOTF"
        ACTUALITE = "actualite", "Actualité BOTF"

    class Format(models.TextChoices):
        TRIBUNE = "tribune", "Tribune"
        COMMUNIQUE = "communique", "Communiqué de presse"
        VIDEO = "video", "Vidéo"
        PODCAST = "podcast", "Podcast"
        DOCUMENTAIRE = "documentaire", "Documentaire"
        DECLARATION = "declaration", "Déclaration officielle"

    class Langue(models.TextChoices):
        FR = "fr", "Français"
        EN = "en", "Anglais"
        ES = "es", "Espagnol"
        AUTRE = "autre", "Autre"

    type = models.CharField("type", max_length=20, choices=Type.choices)
    titre = models.CharField("titre", max_length=300)
    slug = models.SlugField("identifiant", max_length=300, unique=True)
    resume = models.TextField(
        "résumé", blank=True,
        help_text="Résumé court. Pour la presse : « Ce qui s'est passé », le fait essentiel en 1 à 2 phrases, sans paraphraser le média.",
    )
    contenu = models.TextField("texte", blank=True)
    image = models.ImageField("image", upload_to="actualites/", blank=True, validators=valider.IMAGE)
    texte_alternatif = models.CharField("texte alternatif de l'image", max_length=250, blank=True)
    date_publication = models.DateField("date de parution ou de publication")
    langue_origine = models.CharField("langue d'origine", max_length=5, choices=Langue.choices, default=Langue.FR)

    # Revue de presse
    media_nom = models.CharField("média", max_length=150, blank=True, help_text="Ex. Gabonreview, RFI, Le Monde.")
    lien_externe = models.URLField("lien externe", blank=True, max_length=500)
    # Fiche éditoriale d'un article de presse : le résumé dit ce qui s'est passé, ces champs en dégagent le signal.
    acteurs = models.TextField("acteurs clés", blank=True, help_text="Les principaux acteurs concernés.")
    enjeu = models.TextField("pourquoi c'est important", blank=True, help_text="Le point stratégique à retenir.")
    implication_gabon = models.TextField(
        "implication pour le Gabon", blank=True,
        help_text="Uniquement si l'information permet d'en dégager une implication claire.",
    )

    # Événement
    date_debut = models.DateTimeField("début", null=True, blank=True)
    date_fin = models.DateTimeField("fin", null=True, blank=True)
    lieu = models.CharField("lieu", max_length=200, blank=True)
    role_botf = models.CharField("rôle de BOTF", max_length=250, blank=True)
    lien_inscription = models.URLField("lien d'inscription", blank=True, max_length=500)

    # Production BOTF
    format = models.CharField("format", max_length=20, choices=Format.choices, blank=True)
    auteur = models.CharField("auteur", max_length=150, blank=True)
    url_media = models.URLField("vidéo ou podcast (lien YouTube, etc.)", blank=True, max_length=500)
    fichier = models.FileField("fichier PDF", upload_to="actualites/fichiers/", blank=True, validators=valider.PDF)
    droits_utilisation = models.CharField("droits d'utilisation", max_length=250, blank=True)

    themes = models.ManyToManyField(Theme, verbose_name="thèmes", blank=True, related_name="actualites")
    associations = models.ManyToManyField(
        "projets.Association", verbose_name="associations liées", blank=True, related_name="actualites"
    )
    publie = models.BooleanField("publié", default=False)

    objects = ActualiteQuerySet.as_manager()

    class Meta:
        verbose_name = "actualité"
        ordering = ["-date_publication", "-id"]

    def __str__(self):
        return self.titre

    # Champs obligatoires par type (cahier des charges §7.2).
    CHAMPS_REQUIS = {
        Type.PRESSE: ("media_nom", "lien_externe", "resume", "acteurs", "enjeu"),
        Type.EVENEMENT: ("date_debut", "lieu"),
        Type.PRODUCTION: ("format",),
        Type.ACTUALITE: ("contenu",),
    }

    def clean(self):
        erreurs = {
            champ: "Champ obligatoire pour ce type de contenu."
            for champ in self.CHAMPS_REQUIS.get(self.type, ())
            if not getattr(self, champ)
        }
        if self.type == self.Type.PRODUCTION and not (self.url_media or self.fichier):
            erreurs["url_media"] = "Une production doit avoir un lien média ou un fichier PDF."
        if self.date_debut and self.date_fin and self.date_fin < self.date_debut:
            erreurs["date_fin"] = "La fin doit suivre le début."
        if self.image and not self.texte_alternatif:
            erreurs["texte_alternatif"] = "Obligatoire dès qu'une image est ajoutée (accessibilité)."
        if erreurs:
            raise ValidationError(erreurs)
