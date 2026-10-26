from django.conf import settings
from django.db import models
from django.utils import timezone


class SignataireQuerySet(models.QuerySet):
    def valides(self):
        return self.filter(statut=Signataire.Statut.VALIDE)


class Signataire(models.Model):
    """Organisation qui a signé la charte d'engagement (F4). Affichée après validation manuelle par BOTF."""

    class Statut(models.TextChoices):
        EN_ATTENTE = "en_attente", "En attente de validation"
        VALIDE = "valide", "Validé (affiché)"
        REFUSE = "refuse", "Refusé"

    class Categorie(models.TextChoices):
        CHERCHEURS = "chercheurs", "Chercheurs et universités"
        CLINIQUES = "cliniques", "Cliniques et centres ibogaïne"
        ENTREPRISES = "entreprises", "Entreprises pharmaceutiques et biotech"
        INSTITUTIONS = "institutions", "Institutions internationales"
        MEDIAS = "medias", "Médias"
        BAILLEURS = "bailleurs", "Bailleurs"
        AUTRE = "autre", "Autre"

    organisation = models.CharField("organisation", max_length=200)
    pays = models.CharField("pays", max_length=100)
    categorie = models.CharField("catégorie d'acteur", max_length=20, choices=Categorie.choices)
    site_web = models.URLField("site web", blank=True)
    nom_contact = models.CharField("nom du signataire", max_length=150)
    fonction_contact = models.CharField("fonction", max_length=150, blank=True)
    # Données privées : jamais exposées par l'API publique.
    email = models.EmailField("e-mail")
    message = models.TextField("message", blank=True)

    statut = models.CharField("statut", max_length=20, choices=Statut.choices, default=Statut.EN_ATTENTE)
    date_signature = models.DateTimeField("signée le", auto_now_add=True)
    date_validation = models.DateTimeField("validée le", null=True, blank=True)
    # Une signature refusée est effacée quelques mois après le refus (commande purger_donnees_personnelles).
    date_refus = models.DateTimeField("refusée le", null=True, blank=True)
    valide_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, verbose_name="validée par", null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )

    objects = SignataireQuerySet.as_manager()

    class Meta:
        verbose_name = "signataire de la charte"
        verbose_name_plural = "signataires de la charte"
        ordering = ["-date_signature"]

    def __str__(self):
        return f"{self.organisation} ({self.pays})"

    def save(self, *args, **kwargs):
        # Refus décidé depuis la fiche : on date le refus ; une signature repêchée n'en a plus.
        if self.statut == self.Statut.REFUSE:
            self.date_refus = self.date_refus or timezone.now()
        else:
            self.date_refus = None
        if kwargs.get("update_fields") is not None:
            kwargs["update_fields"] = {*kwargs["update_fields"], "date_refus"}
        super().save(*args, **kwargs)

    def valider(self, utilisateur):
        self.statut = self.Statut.VALIDE
        self.date_validation = timezone.now()
        self.valide_par = utilisateur
        self.save(update_fields=["statut", "date_validation", "valide_par"])
