from django.apps import apps
from django.db import transaction
from django.db.models.signals import post_save

from .images import CHAMPS, generer_variantes


def brancher(modele, champ):
    def apres_enregistrement(sender, instance, **kwargs):
        fichier = getattr(instance, champ)
        if fichier:
            # Après validation de la transaction : le fichier est alors bien enregistré.
            transaction.on_commit(lambda: generer_variantes(fichier))

    post_save.connect(apres_enregistrement, sender=modele, weak=False, dispatch_uid=f"variantes_{modele._meta.label}_{champ}")


for etiquette, champ in CHAMPS:
    brancher(apps.get_model(etiquette), champ)
