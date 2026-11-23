from django.urls import include, path

from . import views

urlpatterns = [
    path("contenus/<slug:cle>/", views.contenu, name="contenu"),
    path("gestion/", include("site_web.gestion.urls")),
]
