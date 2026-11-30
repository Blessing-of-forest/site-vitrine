"""
Retours de BOTF du 30/11/2026, à la suite de « 0005_publication_suivi_et_annuaire » :
- catégorie « Centre » : un centre référencé n'a pas forcément signé la charte (voir « référencé le ») ;
- fiche d'Ambio Life Sciences complétée (Mexique et Malte, site officiel) ;
- le rapport de 2012 est cité partout avec son titre et son auteur.
"""

from django.db import migrations, models

RAPPORT = "Iboga : État des lieux & perspectives au Gabon et à l'international, Yann Guignon, Traits d'Union / Fondation Sylvia Bongo Ondimba, 2012"


def appliquer(apps, schema_editor):
    Acteur = apps.get_model("plaidoyer", "Acteur")
    # Une fiche déjà modifiée par l'équipe n'est pas touchée.
    ambio = Acteur.objects.filter(nom="Ambio Life Sciences").first()
    if ambio:
        # Deux implantations, d'après le site officiel (précision confirmée par BOTF).
        if ambio.pays_fr in ("", None, "Mexique"):
            ambio.pays = ambio.pays_fr = "Mexique et Malte"
            ambio.pays_en, ambio.pays_es = "Mexico and Malta", "México y Malta"
        if not ambio.site:
            ambio.site = "https://ambio.life/"
        ambio.save()
    for acteur in Acteur.objects.filter(source__startswith="État des lieux 2012"):
        Acteur.objects.filter(pk=acteur.pk).update(source=acteur.source.replace("État des lieux 2012", RAPPORT))


class Migration(migrations.Migration):
    dependencies = [("plaidoyer", "0006_liens_horizons")]

    operations = [
        migrations.AlterField(
            model_name="acteur",
            name="categorie",
            field=models.CharField(
                choices=[
                    ("association", "Association partenaire de BOTF"),
                    ("institution", "Institution publique"),
                    ("recherche", "Recherche et universités"),
                    ("expertise", "Expertise et partenaires de BOTF"),
                    ("internationale", "Institution internationale"),
                    ("societe_civile", "Société civile"),
                    ("centre", "Centre"),
                ],
                max_length=20,
                verbose_name="catégorie",
            ),
        ),
        migrations.AlterField(
            model_name="acteur",
            name="reference_le",
            field=models.DateField(
                blank=True,
                help_text="Centres : date d'acceptation de la candidature (affiche « Charte signée »).",
                null=True,
                verbose_name="référencé le",
            ),
        ),
        migrations.RunPython(appliquer, migrations.RunPython.noop),
    ]
