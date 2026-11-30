"""Les quatre discussions des « Questions ouvertes » (contenu fourni par BOTF, novembre 2026)."""

from django.db import migrations

RUBRIQUES = [
    (
        "ayants-droit",
        "Qui sont les ayants droit coutumiers ?",
        "Sur quels territoires s'exercent leurs droits, et comment les reconnaître sans en exclure personne ?",
    ),
    (
        "quantites",
        "Quelles quantités prélever ou vendre ?",
        "Quelles quantités peuvent être prélevées ou vendues au titre des droits coutumiers et des droits économiques ? Aucun quota "
        "de récolte ne peut être fixé sérieusement sans un inventaire national de la ressource sauvage et cultivée : comment le réaliser ?",
    ),
    (
        "statut-culture",
        "Quel statut pour la culture de l'iboga ?",
        "Du jardin villageois à la plantation commerciale, quelles règles faut-il pour encourager la plantation sans déposséder les communautés ?",
    ),
    (
        "partage-avantages",
        "Comment partager les avantages ?",
        "Le décret institue un partage des avantages et un Fonds souverain de l'iboga. Comment faire en sorte qu'ils bénéficient "
        "réellement aux détenteurs des savoirs ?",
    ),
]


def creer(apps, schema_editor):
    Rubrique = apps.get_model("forum", "Rubrique")
    for ordre, (slug, titre, question) in enumerate(RUBRIQUES, start=1):
        Rubrique.objects.get_or_create(
            slug=slug, defaults={"titre": titre, "titre_fr": titre, "question": question, "question_fr": question, "ordre": ordre}
        )


class Migration(migrations.Migration):
    dependencies = [("forum", "0001_initial")]

    operations = [migrations.RunPython(creer, migrations.RunPython.noop)]
