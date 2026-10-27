import uuid

from django.db import models
from django.utils import timezone

from core.models import Horodatage


class DemandePartenariat(Horodatage):
    """Demande envoyée depuis « Agir > Devenir partenaire », suivie par l'équipe dans l'admin."""

    class Type(models.TextChoices):
        INSTITUTION = "institution", "Institution publique"
        ONG = "ong", "ONG ou association"
        FONDATION = "fondation", "Fondation ou bailleur"
        RECHERCHE = "recherche", "Recherche"
        MEDIA = "media", "Média"
        ENTREPRISE = "entreprise", "Entreprise"

    class Statut(models.TextChoices):
        NOUVELLE = "nouvelle", "Nouvelle"
        EN_COURS = "en_cours", "En cours d'échange"
        CLOSE = "close", "Traitée ou sans suite"

    organisation = models.CharField("organisation", max_length=200)
    type_partenariat = models.CharField("type de partenariat", max_length=20, choices=Type.choices)
    pays = models.CharField("pays", max_length=100, blank=True)
    nom = models.CharField("nom du contact", max_length=150, blank=True)
    email = models.EmailField("e-mail")
    projet = models.TextField("projet", blank=True)
    langue = models.CharField("langue", max_length=2, default="fr")

    statut = models.CharField("statut", max_length=10, choices=Statut.choices, default=Statut.NOUVELLE)
    notes = models.TextField("notes internes", blank=True)
    # Une demande close est effacée quelque temps après (commande purger_donnees_personnelles).
    close_le = models.DateTimeField("close le", null=True, blank=True)

    class Meta:
        verbose_name = "demande de partenariat"
        verbose_name_plural = "demandes de partenariat"
        ordering = ["-cree_le"]

    def __str__(self):
        return f"{self.organisation} ({self.get_type_partenariat_display()})"

    def save(self, *args, **kwargs):
        if self.statut == self.Statut.CLOSE:
            self.close_le = self.close_le or timezone.now()
        else:
            self.close_le = None
        if kwargs.get("update_fields") is not None:
            kwargs["update_fields"] = {*kwargs["update_fields"], "close_le"}
        super().save(*args, **kwargs)


class InscriptionNewsletterQuerySet(models.QuerySet):
    def confirmees(self):
        return self.filter(confirmee_le__isnull=False)


class InscriptionNewsletter(models.Model):
    """
    Abonné à la newsletter, inscrit en deux temps : l'adresse n'est retenue qu'après un clic sur le lien
    de confirmation reçu par e-mail. Une désinscription efface la ligne.
    """

    email = models.EmailField("e-mail", unique=True)
    langue = models.CharField("langue", max_length=2, default="fr")
    jeton = models.UUIDField("jeton", default=uuid.uuid4, unique=True, editable=False)
    inscrite_le = models.DateTimeField("inscrite le", auto_now_add=True)
    confirmee_le = models.DateTimeField("confirmée le", null=True, blank=True)

    objects = InscriptionNewsletterQuerySet.as_manager()

    class Meta:
        verbose_name = "inscription à la newsletter"
        verbose_name_plural = "inscriptions à la newsletter"
        ordering = ["-inscrite_le"]

    def __str__(self):
        return self.email
