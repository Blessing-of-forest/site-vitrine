from django.db import models
from django.utils.text import slugify


class Horodatage(models.Model):
    cree_le = models.DateTimeField("créé le", auto_now_add=True)
    modifie_le = models.DateTimeField("modifié le", auto_now=True)

    class Meta:
        abstract = True


class PubliableQuerySet(models.QuerySet):
    def publies(self):
        return self.filter(publie=True)


class Referentiel(models.Model):
    """Valeur d'une liste fermée partagée entre plusieurs contenus (filtres du site)."""

    nom = models.CharField("nom", max_length=120, unique=True)
    slug = models.SlugField("identifiant", max_length=120, unique=True, blank=True)
    ordre = models.PositiveSmallIntegerField("ordre", default=0)

    class Meta:
        abstract = True
        ordering = ["ordre", "nom"]

    def __str__(self):
        return self.nom

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nom)
        super().save(*args, **kwargs)


class Province(Referentiel):
    class Meta(Referentiel.Meta):
        verbose_name = "province"


class Rite(Referentiel):
    """Rite ou peuple, nommé comme les communautés le nomment (cahier des charges §3)."""

    class Meta(Referentiel.Meta):
        verbose_name = "rite ou peuple"
        verbose_name_plural = "rites et peuples"


class Domaine(Referentiel):
    """Domaine d'activité d'une association (étiquettes filtrables de l'annuaire)."""

    class Meta(Referentiel.Meta):
        verbose_name = "domaine d'activité"
        verbose_name_plural = "domaines d'activité"


class Theme(Referentiel):
    """Étiquette thématique commune aux actualités, documents et jalons."""

    class Meta(Referentiel.Meta):
        verbose_name = "thème"
