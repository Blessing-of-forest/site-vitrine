from django.core.exceptions import ValidationError
from django.db import models

from core import validators as valider
from core.models import Horodatage, Province, PubliableQuerySet, Rite


class TemoignageQuerySet(models.QuerySet):
    def publies(self):
        return self.filter(statut=Temoignage.Statut.PUBLIE)


class Temoignage(Horodatage):
    """
    Témoignage consenti et vérifié (F2, cahier des charges §5.4).

    Le registre des consentements reste hors du site : on ne stocke ici que sa référence.
    Un témoignage n'est publiable qu'avec une validation communautaire datée, et un contenu
    rituel sacré qu'avec l'accord explicite des détenteurs du rite.
    """

    class Statut(models.TextChoices):
        BROUILLON = "brouillon", "Brouillon"
        EN_VALIDATION = "en_validation", "En validation communautaire"
        PUBLIE = "publie", "Publié (vérifié)"
        RETIRE = "retire", "Retiré à la demande"

    class TypeMedia(models.TextChoices):
        AUDIO = "audio", "Audio"
        VIDEO = "video", "Vidéo"

    titre = models.CharField("titre", max_length=250)
    slug = models.SlugField("identifiant", max_length=250, unique=True)
    nom_affiche = models.CharField(
        "nom affiché", max_length=150, help_text="Tel que la personne a accepté d'être nommée, ex. « Maître de rite, Ngounié »."
    )
    citation = models.TextField("citation mise en avant", blank=True)

    type_media = models.CharField("type de média", max_length=10, choices=TypeMedia.choices)
    media_fichier = models.FileField("fichier original", upload_to="temoignages/", blank=True, validators=valider.AUDIO_VIDEO)
    media_url = models.URLField("lien du média original", blank=True, max_length=500, help_text="Vidéo hébergée hors du site (YouTube, etc.).")
    sous_titres = models.FileField("sous-titres (.vtt)", upload_to="temoignages/sous-titres/", blank=True, validators=valider.SOUS_TITRES)
    transcription = models.TextField("transcription dans la langue d'origine")
    traduction = models.TextField("traduction")
    langue_origine = models.CharField("langue d'origine", max_length=60, help_text="Ex. punu, fang, téké, français.")

    # Fiche de traçabilité
    date_recueil = models.DateField("date du recueil")
    lieu = models.CharField("lieu", max_length=150)
    province = models.ForeignKey(Province, verbose_name="province", on_delete=models.PROTECT, related_name="temoignages")
    rite = models.ForeignKey(Rite, verbose_name="rite ou peuple", null=True, blank=True, on_delete=models.PROTECT, related_name="temoignages")
    association = models.ForeignKey(
        "projets.Association", verbose_name="association liée", null=True, blank=True, on_delete=models.SET_NULL, related_name="temoignages"
    )
    collecteur = models.CharField("recueilli par", max_length=150)
    traducteur = models.CharField("traducteur", max_length=150)
    relecteur_traduction = models.CharField("second traducteur (relecture)", max_length=150, blank=True)
    reference_consentement = models.CharField(
        "référence du consentement", max_length=80, help_text="Numéro dans le registre des consentements tenu hors du site."
    )

    # Validation communautaire
    autorite_validation = models.CharField(
        "autorité qui a validé", max_length=200, blank=True, help_text="Ex. siège Maghanga Ma Nzambe, bureau élu, chef de temple."
    )
    date_validation = models.DateField("date de validation", null=True, blank=True)
    contenu_sacre = models.BooleanField("contient un contenu rituel sacré", default=False)
    accord_detenteurs_rite = models.BooleanField("accord explicite des détenteurs du rite", default=False)

    statut = models.CharField("statut", max_length=20, choices=Statut.choices, default=Statut.BROUILLON)
    date_demande_retrait = models.DateField("demande de retrait reçue le", null=True, blank=True)

    objects = TemoignageQuerySet.as_manager()

    class Meta:
        verbose_name = "témoignage"
        ordering = ["-date_validation", "-date_recueil"]

    def __str__(self):
        return f"{self.titre} ({self.nom_affiche})"

    def clean(self):
        erreurs = {}
        if not (self.media_fichier or self.media_url):
            erreurs["media_url"] = "Le média original (fichier ou lien) est obligatoire."
        if self.statut == self.Statut.PUBLIE:
            if not self.autorite_validation:
                erreurs["autorite_validation"] = "Obligatoire pour publier."
            if not self.date_validation:
                erreurs["date_validation"] = "Obligatoire pour publier."
            if not self.relecteur_traduction:
                erreurs["relecteur_traduction"] = "La traduction doit être relue par un second traducteur avant publication."
            if self.contenu_sacre and not self.accord_detenteurs_rite:
                erreurs["accord_detenteurs_rite"] = "Un contenu sacré ne peut être publié sans l'accord des détenteurs du rite."
            if self.date_demande_retrait:
                erreurs["statut"] = "Une demande de retrait a été reçue : passer le statut à « Retiré »."
        if erreurs:
            raise ValidationError(erreurs)


class Declaration(Horodatage):
    """
    Prise de parole publique d'un représentant des communautés (conférence, audition), déjà diffusée en vidéo.

    Contrairement au témoignage recueilli par BOTF, la vidéo est publiée par son auteur ou par l'organisateur :
    le site n'en reprend que le lien et un résumé.
    """

    titre = models.CharField("titre", max_length=250)
    slug = models.SlugField("identifiant", max_length=250, unique=True)
    intervenant = models.CharField("intervenant", max_length=250, help_text="Ex. Maître Moubeyi Bouale, président de Maghanga Ma Nzambé.")
    organisations = models.ManyToManyField(
        "projets.Association", verbose_name="organisations représentées", blank=True, related_name="declarations"
    )
    resume = models.TextField("résumé")
    lieu = models.CharField("lieu", max_length=150, blank=True, help_text="Ex. New York, États-Unis.")
    evenement = models.CharField("événement", max_length=250, blank=True, help_text="Ex. Psychedelic Science 2025.")
    date = models.DateField("date", null=True, blank=True)
    langues = models.CharField("langues parlées", max_length=150, blank=True, help_text="Ex. anglais, français.")
    url_video = models.URLField("lien de la vidéo", max_length=500, help_text="YouTube de préférence : la vignette est reprise automatiquement.")
    url_video_fr = models.URLField("lien de la version française", max_length=500, blank=True)
    publie = models.BooleanField("publié", default=False)
    ordre = models.PositiveSmallIntegerField("ordre", default=0)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "déclaration"
        ordering = ["ordre", "-date"]

    def __str__(self):
        return self.titre
