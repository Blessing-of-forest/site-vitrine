from django.conf import settings
from django.db import models, transaction
from django.utils import timezone

from core.models import Horodatage


class Membre(Horodatage):
    """
    Compte de l'espace membre, commun au forum « Questions ouvertes » et aux candidatures des centres engagés.
    L'inscription se fait en deux temps : l'adresse est confirmée par e-mail, puis BOTF valide le compte.
    Le compte Django associé n'a jamais accès à l'administration (is_staff faux).
    """

    class Statut(models.TextChoices):
        A_CONFIRMER = "a_confirmer", "Adresse à confirmer"
        EN_ATTENTE = "en_attente", "À valider par BOTF"
        VALIDE = "valide", "Validé"
        REFUSE = "refuse", "Refusé"
        SUSPENDU = "suspendu", "Suspendu"

    class Profil(models.TextChoices):
        TRADITIONNISTE = "traditionniste", "Traditionniste"
        COMMUNAUTE = "communaute", "Communauté ou association"
        CHERCHEUR = "chercheur", "Chercheur ou chercheuse"
        JURISTE = "juriste", "Juriste"
        INSTITUTION = "institution", "Institution"
        CENTRE = "centre", "Centre de soin"
        CITOYEN = "citoyen", "Citoyen ou citoyenne"

    utilisateur = models.OneToOneField(settings.AUTH_USER_MODEL, verbose_name="compte", on_delete=models.CASCADE, related_name="membre")
    nom = models.CharField("nom", max_length=150)
    organisation = models.CharField("organisation ou communauté", max_length=200, blank=True)
    pays = models.CharField("pays", max_length=100)
    profil = models.CharField("profil", max_length=20, choices=Profil.choices)
    langue = models.CharField("langue", max_length=2, default="fr")

    statut = models.CharField("statut", max_length=12, choices=Statut.choices, default=Statut.A_CONFIRMER)
    consentement_le = models.DateTimeField("consentement aux données personnelles le")
    email_confirme_le = models.DateTimeField("adresse confirmée le", null=True, blank=True)
    statut_change_le = models.DateTimeField("statut changé le", default=timezone.now)
    message = models.TextField(
        "message au membre", blank=True, help_text="Facultatif : joint à l'e-mail envoyé en cas de refus ou de suspension."
    )
    notes = models.TextField("notes internes", blank=True)

    class Meta:
        verbose_name = "membre"
        verbose_name_plural = "membres"
        ordering = ["-cree_le"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._statut_initial = self.statut

    def __str__(self):
        return f"{self.nom} ({self.organisation})" if self.organisation else self.nom

    @property
    def email(self):
        return self.utilisateur.email

    @property
    def valide(self):
        return self.statut == self.Statut.VALIDE

    def save(self, *args, **kwargs):
        change = self.pk is not None and self.statut != self._statut_initial
        if change:
            self.statut_change_le = timezone.now()
            if kwargs.get("update_fields") is not None:
                kwargs["update_fields"] = {*kwargs["update_fields"], "statut_change_le"}
        super().save(*args, **kwargs)
        if change:
            ancien, self._statut_initial = self._statut_initial, self.statut
            # Validation, refus ou suspension décidés par BOTF : le membre est prévenu, quelle que soit l'interface utilisée.
            if self.statut in (self.Statut.VALIDE, self.Statut.REFUSE, self.Statut.SUSPENDU):
                from . import emails

                transaction.on_commit(lambda: emails.prevenir_decision(self, ancien))
