from django.db import models

from core.models import Horodatage


class Frequence(models.TextChoices):
    PONCTUEL = "ponctuel", "Don ponctuel"
    MENSUEL = "mensuel", "Don mensuel"


class MontantSuggere(models.Model):
    """Montants proposés en boutons sur la page de don ; le donateur peut toujours saisir un montant libre."""

    frequence = models.CharField("fréquence", max_length=10, choices=Frequence.choices)
    montant = models.PositiveIntegerField("montant (€)")
    ordre = models.PositiveSmallIntegerField("ordre", default=0)
    actif = models.BooleanField("affiché", default=True)

    class Meta:
        verbose_name = "montant suggéré"
        verbose_name_plural = "montants suggérés"
        ordering = ["frequence", "ordre", "montant"]
        constraints = [models.UniqueConstraint(fields=("frequence", "montant"), name="montant_suggere_unique")]

    def __str__(self):
        return f"{self.montant} € ({self.get_frequence_display().lower()})"


class Don(Horodatage):
    """
    Don via Stripe Checkout (F9). Créé « en attente » au moment où le donateur part payer ;
    seul le webhook Stripe le confirme. Un don mensuel est un abonnement : chaque prélèvement
    réussi est un Versement.
    """

    class Statut(models.TextChoices):
        EN_ATTENTE = "en_attente", "En attente de paiement"
        PAYE = "paye", "Payé"
        ACTIF = "actif", "Mensuel actif"
        RESILIE = "resilie", "Mensuel résilié"
        ABANDONNE = "abandonne", "Paiement abandonné"

    frequence = models.CharField("fréquence", max_length=10, choices=Frequence.choices)
    montant = models.DecimalField("montant (€)", max_digits=8, decimal_places=2)
    devise = models.CharField("devise", max_length=3, default="eur")
    statut = models.CharField("statut", max_length=12, choices=Statut.choices, default=Statut.EN_ATTENTE)

    nom = models.CharField("nom", max_length=150, blank=True)
    email = models.EmailField("e-mail")
    anonyme = models.BooleanField("don anonyme", default=False, help_text="Ne jamais citer le nom du donateur publiquement.")
    newsletter = models.BooleanField("accepte la newsletter", default=False)
    langue = models.CharField("langue", max_length=2, default="fr")

    stripe_session_id = models.CharField("session Stripe", max_length=255, unique=True, null=True, blank=True)
    stripe_customer_id = models.CharField("client Stripe", max_length=255, blank=True)
    stripe_subscription_id = models.CharField("abonnement Stripe", max_length=255, blank=True, db_index=True)
    paye_le = models.DateTimeField("premier paiement le", null=True, blank=True)
    resilie_le = models.DateTimeField("résilié le", null=True, blank=True)

    class Meta:
        verbose_name = "don"
        ordering = ["-cree_le"]

    def __str__(self):
        return f"{self.montant} € – {self.get_frequence_display().lower()} – {self.email}"

    @property
    def montant_centimes(self):
        return int(self.montant * 100)


class Versement(models.Model):
    """Paiement effectivement encaissé : un pour un don ponctuel, un par mois pour un don mensuel."""

    don = models.ForeignKey(Don, verbose_name="don", on_delete=models.CASCADE, related_name="versements")
    montant = models.DecimalField("montant (€)", max_digits=8, decimal_places=2)
    # Identifiant de la facture (mensuel) ou du paiement (ponctuel) : empêche les doublons si Stripe renvoie l'événement.
    stripe_reference = models.CharField("référence Stripe", max_length=255, unique=True)
    paye_le = models.DateTimeField("payé le")

    class Meta:
        verbose_name = "versement"
        ordering = ["-paye_le"]

    def __str__(self):
        return f"{self.montant} € le {self.paye_le:%d/%m/%Y}"
