from django.db import models
from django.utils import timezone

from core.models import Horodatage, PubliableQuerySet, Theme


class Jalon(Horodatage):
    """Étape datée du plaidoyer, affichée sur la frise (F3) et liée à sa preuve."""

    class Statut(models.TextChoices):
        ATTEINT = "atteint", "Atteint"
        EN_COURS = "en_cours", "En cours"
        A_OBTENIR = "a_obtenir", "Reste à obtenir"

    class Precision(models.TextChoices):
        JOUR = "jour", "Jour exact"
        MOIS = "mois", "Mois"
        ANNEE = "annee", "Année"

    titre = models.CharField("titre", max_length=250)
    description = models.TextField("description", blank=True)
    date_jalon = models.DateField("date", help_text="Pour une période (ex. juillet–août 2026), indiquer le début et choisir la précision « mois ».")
    precision_date = models.CharField("précision de la date", max_length=10, choices=Precision.choices, default=Precision.JOUR)
    libelle_date = models.CharField("date affichée", max_length=60, blank=True, help_text="Facultatif : remplace l'affichage calculé, ex. « juillet–août 2026 ».")
    statut = models.CharField("statut", max_length=20, choices=Statut.choices, default=Statut.ATTEINT)
    document = models.ForeignKey(
        "ressources.Document", verbose_name="document lié", null=True, blank=True, on_delete=models.SET_NULL, related_name="jalons"
    )
    actualite = models.ForeignKey(
        "actualites.Actualite", verbose_name="actualité liée", null=True, blank=True, on_delete=models.SET_NULL, related_name="jalons"
    )
    themes = models.ManyToManyField(Theme, verbose_name="thèmes", blank=True, related_name="jalons")
    publie = models.BooleanField("publié", default=False)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "jalon du plaidoyer"
        verbose_name_plural = "jalons du plaidoyer"
        ordering = ["date_jalon"]

    def __str__(self):
        return f"{self.date_jalon:%Y-%m-%d} — {self.titre}"


class Recommandation(Horodatage):
    """
    Recommandation de l'état des lieux de 2012 (Y. Guignon), suivie dans « Où en est-on depuis 2012 ? ».
    Les statuts sont validés par BOTF avant publication, puis mis à jour à chaque avancée.
    """

    class Partie(models.TextChoices):
        CADRE = "cadre", "Le cadre juridique (§ 2.1)"
        FILIERE = "filiere", "Les orientations pour la filière (§ 2.2)"

    class Statut(models.TextChoices):
        REALISE = "realise", "Réalisé"
        EN_COURS = "en_cours", "En cours"
        A_FAIRE = "a_faire", "À faire"

    partie = models.CharField("partie de l'état des lieux", max_length=10, choices=Partie.choices)
    intitule = models.CharField("recommandation de 2012", max_length=250)
    situation = models.TextField("situation actuelle", blank=True, help_text="Markdown simple (gras, liens).")
    action = models.TextField("action de BOTF", blank=True, help_text="Uniquement ce que disent les documents fournis. Markdown simple.")
    statut = models.CharField("statut", max_length=10, choices=Statut.choices, default=Statut.A_FAIRE)
    precision_statut = models.CharField(
        "précision du statut", max_length=80, blank=True, help_text="Facultatif, affiché après le statut : ex. « cadre posé, application en cours »."
    )
    ordre = models.PositiveSmallIntegerField("ordre", default=0)
    publie = models.BooleanField("publié", default=False)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "recommandation de 2012"
        verbose_name_plural = "suivi des recommandations de 2012"
        ordering = ["partie", "ordre", "pk"]

    def __str__(self):
        return self.intitule


class Acteur(Horodatage):
    """
    Fiche publique de l'annuaire des acteurs de l'iboga : une institution ou une organisation, jamais
    une personne (les fonctions changent, les institutions restent). Aucun numéro ni e-mail n'est publié :
    les institutions renvoient à leur page de contact officielle, les associations passent par BOTF.
    """

    class Categorie(models.TextChoices):
        ASSOCIATION = "association", "Association partenaire de BOTF"
        INSTITUTION = "institution", "Institution publique"
        RECHERCHE = "recherche", "Recherche et universités"
        EXPERTISE = "expertise", "Expertise et partenaires de BOTF"
        INTERNATIONALE = "internationale", "Institution internationale"
        SOCIETE_CIVILE = "societe_civile", "Société civile"
        CENTRE = "centre", "Centre"

    class Zone(models.TextChoices):
        GABON = "gabon", "Au Gabon"
        INTERNATIONAL = "international", "À l'international"

    nom = models.CharField("nom", max_length=250)
    sigle = models.CharField("sigle", max_length=40, blank=True)
    categorie = models.CharField("catégorie", max_length=20, choices=Categorie.choices)
    zone = models.CharField("zone", max_length=15, choices=Zone.choices, default=Zone.GABON)
    pays = models.CharField("pays", max_length=100, blank=True)
    site = models.URLField("site officiel", blank=True)
    page_contact = models.URLField("page de contact officielle", blank=True, help_text="Institutions : lien affiché à la place d'une mise en relation.")
    mise_en_relation = models.BooleanField(
        "mise en relation par BOTF", default=False, help_text="Affiche le bouton « Demander une mise en relation » (associations et organisations)."
    )
    a_confirmer = models.BooleanField("intitulé à confirmer", default=False, help_text="Affiche la mention « à confirmer » sur la fiche.")
    source = models.CharField("source", max_length=200, blank=True)
    verifie_le = models.DateField("vérifié le", null=True, blank=True)
    reference_le = models.DateField("référencé le", null=True, blank=True, help_text="Centres : date d'acceptation de la candidature (affiche « Charte signée »).")
    ordre = models.PositiveSmallIntegerField("ordre", default=0)
    publie = models.BooleanField("publié", default=False)

    objects = PubliableQuerySet.as_manager()

    class Meta:
        verbose_name = "acteur de l'annuaire"
        verbose_name_plural = "annuaire des acteurs"
        ordering = ["zone", "categorie", "ordre", "nom"]

    def __str__(self):
        return f"{self.nom} ({self.sigle})" if self.sigle else self.nom


class DemandeMiseEnRelation(Horodatage):
    """
    Demande envoyée depuis l'annuaire : BOTF la transmet à l'organisation si celle-ci est d'accord.
    Les coordonnées restent internes et ne sont jamais publiées.
    """

    class Statut(models.TextChoices):
        RECUE = "recue", "Reçue"
        TRANSMISE = "transmise", "Transmise"
        REFUSEE = "refusee", "Refusée"

    acteur = models.ForeignKey(Acteur, verbose_name="organisation visée", null=True, on_delete=models.SET_NULL, related_name="demandes")
    acteur_nom = models.CharField("organisation visée (nom)", max_length=250, help_text="Conservé si la fiche est supprimée.")
    nom = models.CharField("nom du demandeur", max_length=150)
    organisation = models.CharField("organisation du demandeur", max_length=200, blank=True)
    email = models.EmailField("e-mail")
    qui = models.TextField("qui êtes-vous ?", max_length=1000)
    motif = models.TextField("motif", max_length=3000)
    langue = models.CharField("langue", max_length=2, default="fr")

    statut = models.CharField("statut", max_length=10, choices=Statut.choices, default=Statut.RECUE)
    notes = models.TextField("notes internes", blank=True)
    # Une demande transmise ou refusée est effacée quelque temps après (commande purger_donnees_personnelles).
    close_le = models.DateTimeField("traitée le", null=True, blank=True)

    class Meta:
        verbose_name = "demande de mise en relation"
        verbose_name_plural = "demandes de mise en relation"
        ordering = ["-cree_le"]

    def __str__(self):
        return f"{self.nom} → {self.acteur_nom}"

    def save(self, *args, **kwargs):
        if self.acteur_id and not self.acteur_nom:
            self.acteur_nom = str(self.acteur)
        if self.statut == self.Statut.RECUE:
            self.close_le = None
        else:
            self.close_le = self.close_le or timezone.now()
        if kwargs.get("update_fields") is not None:
            kwargs["update_fields"] = {*kwargs["update_fields"], "close_le"}
        super().save(*args, **kwargs)
