from datetime import timedelta

from django.core.files.storage import storages
from django.core.validators import FileExtensionValidator
from django.db import models, transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone

from core.models import Horodatage
from core.validators import TailleMax

PIECE = [FileExtensionValidator(["pdf", "jpg", "jpeg", "png"]), TailleMax("TAILLE_MAX_DOCUMENT")]


def stockage_prive():
    """Pièces justificatives : jamais servies publiquement, accès réservé au centre candidat et à l'équipe de BOTF."""
    return storages["prive"]


def un_an_apres(jour):
    try:
        return jour.replace(year=jour.year + 1)
    except ValueError:  # 29 février
        return jour + timedelta(days=365)


class Candidature(Horodatage):
    """Candidature d'un centre de soin à la charte « Centres engagés », examinée par BOTF et revue chaque année."""

    class Statut(models.TextChoices):
        RECUE = "recue", "Reçue"
        EN_EXAMEN = "en_examen", "En examen"
        ACCEPTEE = "acceptee", "Acceptée"
        REFUSEE = "refusee", "Refusée"
        RETIREE = "retiree", "Retirée"

    OUVERTES = (Statut.RECUE, Statut.EN_EXAMEN)

    membre = models.ForeignKey(
        "membres.Membre", verbose_name="compte du candidat", null=True, blank=True, on_delete=models.SET_NULL, related_name="candidatures"
    )
    # Identité du centre.
    nom_centre = models.CharField("nom du centre", max_length=200)
    pays = models.CharField("pays", max_length=100)
    responsables = models.TextField("responsables", max_length=1000)
    site = models.URLField("site", blank=True)
    # Engagements décrits par le centre.
    cadre_legal = models.TextField("cadre légal et autorisations dans son pays", max_length=5000)
    origine = models.TextField("origine de l'iboga ou de l'ibogaïne et traçabilité", max_length=5000)
    partage_avantages = models.TextField("mécanisme de partage des avantages", max_length=5000)
    encadrement_medical = models.TextField("encadrement médical des soins", max_length=5000)
    charte_signee_le = models.DateTimeField("charte signée le")
    langue = models.CharField("langue", max_length=2, default="fr")

    # Examen par BOTF.
    statut = models.CharField("statut", max_length=10, choices=Statut.choices, default=Statut.RECUE)
    message = models.TextField("message au centre", blank=True, help_text="Facultatif : joint à l'e-mail envoyé quand le statut change.")
    notes = models.TextField("notes internes", blank=True)
    acceptee_le = models.DateField("référencé le", null=True, blank=True)
    renouvellement_le = models.DateField(
        "revue annuelle le", null=True, blank=True, help_text="Un an après l'acceptation ; un rappel part 30 jours avant."
    )
    rappel_pour = models.DateField("rappel envoyé pour l'échéance du", null=True, blank=True, editable=False)
    acteur = models.OneToOneField(
        "plaidoyer.Acteur", verbose_name="fiche de l'annuaire", null=True, blank=True, on_delete=models.SET_NULL, related_name="candidature"
    )
    close_le = models.DateTimeField("close le", null=True, blank=True, editable=False)

    class Meta:
        verbose_name = "candidature de centre"
        verbose_name_plural = "candidatures des centres"
        ordering = ["-cree_le"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._statut_initial = self.statut

    def __str__(self):
        return f"{self.nom_centre} ({self.pays})"

    @property
    def ouverte(self):
        return self.statut in self.OUVERTES

    def save(self, *args, **kwargs):
        change = self.pk is not None and self.statut != self._statut_initial
        if self.statut == self.Statut.ACCEPTEE and self.acceptee_le is None:
            self.acceptee_le = timezone.localdate()
        if self.statut == self.Statut.ACCEPTEE and self.renouvellement_le is None:
            self.renouvellement_le = un_an_apres(self.acceptee_le)
        self.close_le = (self.close_le or timezone.now()) if self.statut in (self.Statut.REFUSEE, self.Statut.RETIREE) else None
        if kwargs.get("update_fields") is not None:
            kwargs["update_fields"] = {*kwargs["update_fields"], "acceptee_le", "renouvellement_le", "close_le"}
        with transaction.atomic():
            super().save(*args, **kwargs)
            self.mettre_a_jour_annuaire()
        if change:
            self._statut_initial = self.statut
            if self.membre_id and self.statut != self.Statut.RETIREE:
                from . import emails

                transaction.on_commit(lambda: emails.prevenir_centre(self))

    def mettre_a_jour_annuaire(self):
        """Centre accepté : fiche publiée dans la catégorie « Centres engagés » ; sinon fiche retirée de l'annuaire."""
        from plaidoyer.models import Acteur

        if self.statut == self.Statut.ACCEPTEE:
            acteur = self.acteur or Acteur(categorie=Acteur.Categorie.CENTRE)
            acteur.nom = self.nom_centre
            acteur.pays = self.pays
            acteur.zone = Acteur.Zone.GABON if self.pays.strip().lower() == "gabon" else Acteur.Zone.INTERNATIONAL
            acteur.site = self.site
            acteur.source = "Charte des centres engagés"
            acteur.reference_le = self.acceptee_le
            acteur.verifie_le = acteur.verifie_le or self.acceptee_le
            acteur.mise_en_relation = True
            acteur.publie = True
            acteur.save()
            if self.acteur_id != acteur.pk:
                self.acteur = acteur
                type(self).objects.filter(pk=self.pk).update(acteur=acteur)
        elif self.acteur_id and self.acteur.publie:
            self.acteur.publie = False
            self.acteur.save(update_fields=["publie"])


class PieceJustificative(Horodatage):
    class Type(models.TextChoices):
        CADRE_LEGAL = "cadre_legal", "Cadre légal et autorisations"
        TRACABILITE = "tracabilite", "Origine et traçabilité"
        PARTAGE = "partage", "Partage des avantages"
        MEDICAL = "medical", "Encadrement médical"
        AUTRE = "autre", "Autre"

    candidature = models.ForeignKey(Candidature, verbose_name="candidature", on_delete=models.CASCADE, related_name="pieces")
    type_piece = models.CharField("type", max_length=12, choices=Type.choices, default=Type.AUTRE)
    fichier = models.FileField("fichier", upload_to="centres/", storage=stockage_prive, validators=PIECE, help_text="PDF, JPG ou PNG.")
    nom = models.CharField("nom du fichier", max_length=200, blank=True)

    class Meta:
        verbose_name = "pièce justificative"
        verbose_name_plural = "pièces justificatives"
        ordering = ["cree_le"]

    def __str__(self):
        return self.nom or self.fichier.name


@receiver(post_delete, sender=PieceJustificative)
def effacer_fichier(sender, instance, **kwargs):
    # Candidature effacée (purge, suppression) : le fichier ne doit pas rester dans le stockage.
    if instance.fichier:
        instance.fichier.delete(save=False)
