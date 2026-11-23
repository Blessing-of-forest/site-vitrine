from django.contrib import admin

from .models import Contenu, Media, Revision


@admin.register(Media)
class MediaAdmin(admin.ModelAdmin):
    list_display = ("__str__", "type", "largeur", "hauteur", "cree_le", "ajoute_par")
    list_filter = ("type",)
    search_fields = ("titre", "texte_alternatif", "legende", "fichier")
    readonly_fields = ("type", "largeur", "hauteur", "taille", "ajoute_par", "cree_le", "modifie_le")


class RevisionInline(admin.TabularInline):
    model = Revision
    extra = 0
    fields = ("cree_le", "auteur", "note")
    readonly_fields = fields
    can_delete = False


@admin.register(Contenu)
class ContenuAdmin(admin.ModelAdmin):
    """Les contenus se modifient dans l'interface de gestion (/gestion) ; ici, en secours."""

    list_display = ("cle", "publie_le", "modifie_le", "modifie_par")
    readonly_fields = ("publie_le", "modifie_le", "modifie_par")
    inlines = (RevisionInline,)
