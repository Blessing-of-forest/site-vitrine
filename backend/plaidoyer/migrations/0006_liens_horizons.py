"""Liens du document BOTF (déclaration et projection du film) oubliés dans le suivi, et période écrite « 2020 à 2023 »."""

from django.db import migrations

AVANT = "déclaration à la Horizons Conference et projection du film « Iboga Voices from Gabon »."
APRES = (
    "[déclaration](https://youtu.be/ELLpdhdQB1Y) à la Horizons Conference et "
    "[projection du film « Iboga Voices from Gabon »](https://www.youtube.com/watch?v=WkXfGX4Wcn8&t=743s)."
)


def ajouter(apps, schema_editor):
    Recommandation = apps.get_model("plaidoyer", "Recommandation")
    # Un texte déjà modifié par l'équipe n'est pas touché.
    for recommandation in Recommandation.objects.filter(action_fr__endswith=AVANT):
        texte = recommandation.action_fr.replace(AVANT, APRES)
        Recommandation.objects.filter(pk=recommandation.pk).update(action=texte, action_fr=texte)
    for recommandation in Recommandation.objects.filter(action_fr__contains="(2020–2023)"):
        texte = recommandation.action_fr.replace("(2020–2023)", "(2020 à 2023)")
        Recommandation.objects.filter(pk=recommandation.pk).update(action=texte, action_fr=texte)


class Migration(migrations.Migration):
    dependencies = [("plaidoyer", "0005_publication_suivi_et_annuaire")]

    operations = [migrations.RunPython(ajouter, migrations.RunPython.noop)]
