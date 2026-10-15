"""Valeurs de départ des listes fermées (cahier des charges §5, §7.1, §7.2)."""

from django.db import migrations

PROVINCES = [
    "Estuaire",
    "Haut-Ogooué",
    "Moyen-Ogooué",
    "Ngounié",
    "Nyanga",
    "Ogooué-Ivindo",
    "Ogooué-Lolo",
    "Ogooué-Maritime",
    "Woleu-Ntem",
]

# (slug, français, anglais, espagnol)
THEMES = [
    ("plaidoyer", "Plaidoyer", "Advocacy", "Incidencia"),
    ("biopiraterie", "Biopiraterie", "Biopiracy", "Biopiratería"),
    ("conservation", "Conservation", "Conservation", "Conservación"),
    ("communautes", "Communautés", "Communities", "Comunidades"),
    ("international", "International", "International", "Internacional"),
    ("rites", "Rites", "Rites", "Ritos"),
]

DOMAINES = [
    ("agroforesterie-iboga", "Agroforesterie iboga", "Iboga agroforestry", "Agroforestería de iboga"),
    ("pfnl", "PFNL", "Non-timber forest products", "Productos forestales no madereros"),
    ("foret-communautaire", "Forêt communautaire", "Community forest", "Bosque comunitario"),
    ("apiculture", "Apiculture", "Beekeeping", "Apicultura"),
    ("peche-pisciculture", "Pêche et pisciculture", "Fishing and fish farming", "Pesca y piscicultura"),
    ("elevage", "Élevage", "Livestock farming", "Ganadería"),
    ("artisanat", "Artisanat", "Crafts", "Artesanía"),
    ("guerison-traditionnelle", "Guérison traditionnelle", "Traditional healing", "Sanación tradicional"),
    ("transmission-jeunes", "Transmission aux jeunes", "Passing knowledge to youth", "Transmisión a los jóvenes"),
]


def creer(apps, schema_editor):
    Province = apps.get_model("core", "Province")
    Theme = apps.get_model("core", "Theme")
    Domaine = apps.get_model("core", "Domaine")
    from django.utils.text import slugify

    for ordre, nom in enumerate(PROVINCES):
        Province.objects.get_or_create(slug=slugify(nom), defaults={"nom": nom, "ordre": ordre})
    for modele, valeurs in ((Theme, THEMES), (Domaine, DOMAINES)):
        for ordre, (slug, fr, en, es) in enumerate(valeurs):
            modele.objects.get_or_create(
                slug=slug, defaults={"nom": fr, "nom_fr": fr, "nom_en": en, "nom_es": es, "ordre": ordre}
            )


class Migration(migrations.Migration):
    dependencies = [("core", "0001_initial")]

    operations = [migrations.RunPython(creer, migrations.RunPython.noop)]
