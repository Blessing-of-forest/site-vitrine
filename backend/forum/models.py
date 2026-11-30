from django.core.files.storage import storages
from django.db import models, transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone
from django.utils.text import slugify

from core import validators as valider
from core.models import Horodatage


def stockage_prive():
    """Pièces jointes servies par l'API seulement, une fois la contribution publiée."""
    return storages["prive"]


class Rubrique(models.Model):
    """Une discussion des « Questions ouvertes » : une question posée par BOTF."""

    titre = models.CharField("titre", max_length=200)
    slug = models.SlugField("identifiant", max_length=80, unique=True, blank=True)
    question = models.TextField("question", help_text="Texte affiché sous le titre.")
    ordre = models.PositiveSmallIntegerField("ordre", default=0)
    ouverte = models.BooleanField("ouverte aux contributions", default=True)

    class Meta:
        verbose_name = "rubrique du forum"
        verbose_name_plural = "rubriques du forum"
        ordering = ["ordre", "pk"]

    def __str__(self):
        return self.titre

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.titre)[:80]
        super().save(*args, **kwargs)


class Contribution(Horodatage):
    """Contribution d'un membre validé, relue par BOTF avant publication."""

    class Statut(models.TextChoices):
        EN_ATTENTE = "en_attente", "À relire"
        PUBLIEE = "publiee", "Publiée"
        REFUSEE = "refusee", "Refusée"

    rubrique = models.ForeignKey(Rubrique, verbose_name="rubrique", on_delete=models.PROTECT, related_name="contributions")
    # Un membre qui supprime son compte : ses contributions publiées restent, sans son nom.
    membre = models.ForeignKey("membres.Membre", verbose_name="membre", null=True, blank=True, on_delete=models.SET_NULL, related_name="contributions")
    texte = models.TextField("contribution", max_length=5000)
    document = models.FileField(
        "document joint", upload_to="forum/", storage=stockage_prive, blank=True, validators=valider.PDF, help_text="PDF, facultatif."
    )
    langue = models.CharField("langue", max_length=2, default="fr")

    statut = models.CharField("statut", max_length=12, choices=Statut.choices, default=Statut.EN_ATTENTE)
    message = models.TextField("message à l'auteur", blank=True, help_text="Facultatif : joint à l'e-mail envoyé en cas de refus.")
    publiee_le = models.DateTimeField("publiée le", null=True, blank=True)

    class Meta:
        verbose_name = "contribution"
        verbose_name_plural = "contributions"
        ordering = ["-cree_le"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._statut_initial = self.statut

    def __str__(self):
        auteur = self.membre.nom if self.membre else "ancien membre"
        return f"{self.rubrique} — {auteur}"

    def save(self, *args, **kwargs):
        change = self.pk is not None and self.statut != self._statut_initial
        if self.statut == self.Statut.PUBLIEE and self.publiee_le is None:
            self.publiee_le = timezone.now()
            if kwargs.get("update_fields") is not None:
                kwargs["update_fields"] = {*kwargs["update_fields"], "publiee_le"}
        super().save(*args, **kwargs)
        if change:
            self._statut_initial = self.statut
            if self.statut in (self.Statut.PUBLIEE, self.Statut.REFUSEE) and self.membre_id:
                from . import emails

                transaction.on_commit(lambda: emails.prevenir_auteur(self))


@receiver(post_delete, sender=Contribution)
def effacer_document(sender, instance, **kwargs):
    if instance.document:
        instance.document.delete(save=False)
