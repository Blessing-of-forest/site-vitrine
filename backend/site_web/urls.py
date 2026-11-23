from django.urls import include, path

from . import carte_brevets, views

urlpatterns = [
    path("carte-brevets/", carte_brevets.carte_brevets, name="carte-brevets"),
    path("contenus/<slug:cle>/", views.contenu, name="contenu"),
    path("gestion/", include("site_web.gestion.urls")),
]
