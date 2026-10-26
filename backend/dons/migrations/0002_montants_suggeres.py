from django.db import migrations

# Valeurs de départ, modifiables dans l'admin.
MONTANTS = {"ponctuel": (20, 50, 100), "mensuel": (10, 25, 50)}


def creer(apps, schema_editor):
    MontantSuggere = apps.get_model("dons", "MontantSuggere")
    for frequence, montants in MONTANTS.items():
        for ordre, montant in enumerate(montants):
            MontantSuggere.objects.get_or_create(frequence=frequence, montant=montant, defaults={"ordre": ordre})


class Migration(migrations.Migration):
    dependencies = [("dons", "0001_initial")]

    operations = [migrations.RunPython(creer, migrations.RunPython.noop)]
