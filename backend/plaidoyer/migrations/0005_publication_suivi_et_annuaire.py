"""
Retours de BOTF (30 novembre 2026) :
- le suivi des 15 recommandations de 2012 est publié dès maintenant, pour relecture sur le site ;
- l'annuaire ne liste plus d'acteur lié à la France, où l'iboga est interdit, ni Americans for Ibogaine (AFI) ;
- ajout d'Ambio Life Sciences dans la catégorie « Centres engagés » ;
- pays du siège renseigné pour les institutions internationales et Durabilis & Co Africa (Bénin), pour que le filtre par pays les retrouve.
"""

from django.db import migrations

RETIRES = [
    "Americans for Ibogaine",
    "Ambassade de France",
    "Agence française de sécurité sanitaire des produits de santé",
    "Mission interministérielle de vigilance et de lutte contre les dérives sectaires",
]
SIEGES = {
    "Office des Nations unies contre la drogue et le crime": "Autriche",
    "Organisation mondiale de la santé, unité Médecine traditionnelle, complémentaire et intégrative": "Suisse",
    "Organisation mondiale de la propriété intellectuelle": "Suisse",
    # Partenaire d'expertise de BOTF (précision de BOTF).
    "Durabilis & Co Africa": "Bénin",
}
AMBIO = "Ambio Life Sciences"


def appliquer(apps, schema_editor):
    Recommandation = apps.get_model("plaidoyer", "Recommandation")
    Acteur = apps.get_model("plaidoyer", "Acteur")

    Recommandation.objects.update(publie=True)

    Acteur.objects.filter(nom__in=RETIRES).delete()
    Acteur.objects.filter(pays__iexact="France").delete()
    Acteur.objects.filter(pays_fr__iexact="France").delete()

    for nom, pays in SIEGES.items():
        Acteur.objects.filter(nom=nom, pays="").update(pays=pays, pays_fr=pays)

    if not Acteur.objects.filter(nom=AMBIO).exists():
        Acteur.objects.create(
            nom=AMBIO,
            categorie="centre",
            zone="international",
            pays="Mexique",
            pays_fr="Mexique",
            source="Ajout demandé par BOTF, novembre 2026",
            mise_en_relation=True,
            publie=True,
            ordre=0,
        )


class Migration(migrations.Migration):
    dependencies = [("plaidoyer", "0004_acteur_reference_le")]

    operations = [migrations.RunPython(appliquer, migrations.RunPython.noop)]
