from django.urls import path
from rest_framework.routers import SimpleRouter

from . import auth, carte_brevets, comptes, vues

routeur = SimpleRouter()
routeur.register("medias", vues.MediaVueEnsemble, basename="gestion-media")
routeur.register("utilisateurs", comptes.CompteVueEnsemble, basename="gestion-utilisateur")

modeles = vues.ModeleVueEnsemble
urlpatterns = [
    path("session/", auth.session, name="gestion-session"),
    path("connexion/", auth.connexion, name="gestion-connexion"),
    path("deconnexion/", auth.deconnexion, name="gestion-deconnexion"),
    path("compte/mot-de-passe/", auth.mot_de_passe, name="gestion-mot-de-passe"),
    path("menu/", vues.schema_menu, name="gestion-menu"),
    path("tableau-de-bord/", vues.tableau_de_bord, name="gestion-tableau-de-bord"),
    path("groupes/", comptes.groupes, name="gestion-groupes"),
    path("carte-brevets/", carte_brevets.carte_brevets, name="gestion-carte-brevets"),
    path("contenus/", vues.liste_contenus, name="gestion-contenus"),
    path("contenus/<slug:cle>/", vues.contenu, name="gestion-contenu"),
    path("contenus/<slug:cle>/publier/", vues.publier, name="gestion-publier"),
    path("contenus/<slug:cle>/versions/", vues.versions, name="gestion-versions"),
    path("contenus/<slug:cle>/versions/<int:identifiant>/restaurer/", vues.restaurer, name="gestion-restaurer"),
    path("modeles/<str:modele>/", modeles.as_view({"get": "list", "post": "create"}), name="gestion-liste"),
    path("modeles/<str:modele>/description/", modeles.as_view({"get": "decrire_modele"}), name="gestion-description"),
    path("modeles/<str:modele>/choix/", modeles.as_view({"get": "choix"}), name="gestion-choix"),
    path("modeles/<str:modele>/supprimer/", modeles.as_view({"post": "supprimer"}), name="gestion-supprimer"),
    path("modeles/<str:modele>/actions/<str:nom>/", modeles.as_view({"post": "action_groupee"}), name="gestion-action"),
    path(
        "modeles/<str:modele>/<int:pk>/",
        modeles.as_view({"get": "retrieve", "put": "update", "patch": "partial_update", "delete": "destroy"}),
        name="gestion-fiche",
    ),
    *routeur.urls,
]
