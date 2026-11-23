"""
Ce que l'équipe BOTF personnalise elle-même depuis l'interface de gestion (/gestion) :
la médiathèque, l'apparence (couleurs, polices, logo, textes de l'interface) et les contenus
des pages (textes, images, listes, sections visibles et leur ordre).

La structure des pages et les textes par défaut sont décrits côté front (registre des contenus) :
le back ne garde que ce que l'équipe a modifié, sous forme de document JSON par page.
"""

import json
from pathlib import PurePosixPath

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator
from django.db import models
from PIL import Image

from core import validators as valider
from core.models import Horodatage

EXTENSIONS_IMAGE = ("jpg", "jpeg", "png", "webp")
EXTENSIONS_DOCUMENT = ("pdf",)
# Un document de contenu (page, apparence) reste léger : au-delà, c'est qu'un fichier y a été collé.
TAILLE_MAX_CONTENU = 512 * 1024
# Versions gardées par contenu : de quoi revenir en arrière sans encombrer la base.
REVISIONS_GARDEES = 30


class Media(Horodatage):
    """Image ou PDF de la médiathèque, réutilisable dans toutes les pages."""

    class Type(models.TextChoices):
        IMAGE = "image", "Image"
        DOCUMENT = "document", "Document PDF"

    fichier = models.FileField(
        "fichier",
        upload_to="medias/%Y/%m/",
        validators=[FileExtensionValidator([*EXTENSIONS_IMAGE, *EXTENSIONS_DOCUMENT]), valider.TailleMax("TAILLE_MAX_DOCUMENT")],
        help_text="JPG, PNG, WebP ou PDF. Pas de SVG : il peut contenir du code exécuté par le navigateur.",
    )
    titre = models.CharField("titre", max_length=200, blank=True)
    texte_alternatif = models.CharField(
        "texte alternatif", max_length=250, blank=True, help_text="Décrit l'image pour les personnes qui ne la voient pas."
    )
    legende = models.CharField("légende", max_length=300, blank=True)
    credit = models.CharField("crédit", max_length=200, blank=True)
    type = models.CharField("type", max_length=10, choices=Type.choices, editable=False)
    largeur = models.PositiveIntegerField("largeur (px)", null=True, blank=True, editable=False)
    hauteur = models.PositiveIntegerField("hauteur (px)", null=True, blank=True, editable=False)
    taille = models.PositiveIntegerField("taille (octets)", default=0, editable=False)
    ajoute_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, verbose_name="ajouté par", null=True, blank=True, on_delete=models.SET_NULL, editable=False
    )

    class Meta:
        verbose_name = "média"
        verbose_name_plural = "médiathèque"
        ordering = ["-cree_le"]

    def __str__(self):
        return self.titre or PurePosixPath(self.fichier.name).name

    def save(self, *args, **kwargs):
        if self.fichier:
            extension = PurePosixPath(self.fichier.name).suffix.lower().lstrip(".")
            self.type = self.Type.IMAGE if extension in EXTENSIONS_IMAGE else self.Type.DOCUMENT
            try:
                self.taille = self.fichier.size
            except OSError:
                pass
        if not self.titre and self.fichier:
            self.titre = PurePosixPath(self.fichier.name).stem.replace("-", " ").replace("_", " ")[:200]
        super().save(*args, **kwargs)
        if self.type == self.Type.IMAGE and not self.largeur:
            # Dimensions lues une fois le fichier enregistré (le fichier envoyé n'est plus ouvert ensuite).
            try:
                with self.fichier.open("rb"), Image.open(self.fichier) as image:
                    self.largeur, self.hauteur = image.size
                Media.objects.filter(pk=self.pk).update(largeur=self.largeur, hauteur=self.hauteur)
            except (OSError, ValueError):
                pass


def verifier_document(donnees):
    if not isinstance(donnees, dict):
        raise ValidationError("Le contenu doit être un objet JSON.")
    if len(json.dumps(donnees, ensure_ascii=False).encode()) > TAILLE_MAX_CONTENU:
        raise ValidationError("Contenu trop volumineux : déposez les images et PDF dans la médiathèque.")


class Contenu(models.Model):
    """
    Personnalisation d'une page (clé « accueil », « iboga »…) ou de l'apparence (« apparence »).

    `publie` est ce que voient les visiteurs ; `brouillon`, ce que l'équipe prépare et prévisualise.
    """

    cle = models.SlugField("clé", max_length=60, unique=True)
    publie = models.JSONField("version publiée", default=dict, blank=True, validators=[verifier_document])
    brouillon = models.JSONField("brouillon", null=True, blank=True, validators=[verifier_document])
    publie_le = models.DateTimeField("publié le", null=True, blank=True)
    modifie_le = models.DateTimeField("modifié le", auto_now=True)
    modifie_par = models.ForeignKey(settings.AUTH_USER_MODEL, verbose_name="modifié par", null=True, blank=True, on_delete=models.SET_NULL)

    class Meta:
        verbose_name = "contenu du site"
        verbose_name_plural = "contenus du site"
        ordering = ["cle"]

    def __str__(self):
        return self.cle

    def archiver(self, auteur, note=""):
        """Garde la version publiée actuelle dans l'historique avant qu'elle ne soit remplacée."""
        Revision.objects.create(contenu=self, donnees=self.publie, auteur=auteur, note=note)
        anciennes = self.revisions.order_by("-cree_le").values_list("pk", flat=True)[REVISIONS_GARDEES:]
        Revision.objects.filter(pk__in=list(anciennes)).delete()


class Revision(models.Model):
    contenu = models.ForeignKey(Contenu, verbose_name="contenu", on_delete=models.CASCADE, related_name="revisions")
    donnees = models.JSONField("version", default=dict)
    note = models.CharField("note", max_length=200, blank=True)
    auteur = models.ForeignKey(settings.AUTH_USER_MODEL, verbose_name="auteur", null=True, blank=True, on_delete=models.SET_NULL)
    cree_le = models.DateTimeField("remplacée le", auto_now_add=True)

    class Meta:
        verbose_name = "version précédente"
        verbose_name_plural = "versions précédentes"
        ordering = ["-cree_le"]

    def __str__(self):
        return f"{self.contenu.cle} · {self.cree_le:%d/%m/%Y %H:%M}"
