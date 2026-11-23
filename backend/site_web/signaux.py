from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from core.images import LARGEURS, chemin_variante, generer_variantes

from .models import Media


@receiver(post_save, sender=Media, dispatch_uid="variantes_media")
def variantes_media(sender, instance, **kwargs):
    # Versions WebP allégées pour les images seulement (pas pour les PDF).
    if instance.type == Media.Type.IMAGE and instance.fichier:
        fichier = instance.fichier
        transaction.on_commit(lambda: generer_variantes(fichier))


@receiver(post_delete, sender=Media, dispatch_uid="fichiers_media")
def supprimer_fichiers(sender, instance, **kwargs):
    # Un média supprimé de la médiathèque ne laisse aucun fichier orphelin.
    if not instance.fichier:
        return
    stockage, nom = instance.fichier.storage, instance.fichier.name
    for chemin in [nom, *(chemin_variante(nom, l) for l in LARGEURS)]:
        if stockage.exists(chemin):
            stockage.delete(chemin)
