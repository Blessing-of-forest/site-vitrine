from django.core.management import call_command
from django.db import migrations


def creer_table(apps, schema_editor):
    # Table du cache partagé (réglage CACHES) : limites anti-abus communes à tous les processus.
    call_command("createcachetable", database=schema_editor.connection.alias, verbosity=0)


class Migration(migrations.Migration):
    dependencies = [("core", "0002_referentiels_initiaux")]

    operations = [migrations.RunPython(creer_table, migrations.RunPython.noop)]
