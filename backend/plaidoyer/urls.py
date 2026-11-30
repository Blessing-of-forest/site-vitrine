from django.urls import path

from . import views

urlpatterns = [
    path("plaidoyer/suivi/", views.SuiviView.as_view(), name="suivi-recommandations"),
    path("plaidoyer/mises-en-relation/", views.MiseEnRelationView.as_view(), name="mise-en-relation"),
]
