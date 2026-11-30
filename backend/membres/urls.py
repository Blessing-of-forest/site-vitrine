from django.urls import path

from . import views

urlpatterns = [
    path("inscription/", views.InscriptionView.as_view(), name="membre-inscription"),
    path("confirmer/", views.ConfirmationView.as_view(), name="membre-confirmer"),
    path("connexion/", views.ConnexionView.as_view(), name="membre-connexion"),
    path("deconnexion/", views.DeconnexionView.as_view(), name="membre-deconnexion"),
    path("moi/", views.MoiView.as_view(), name="membre-moi"),
    path("mot-de-passe/", views.ChangementMotDePasseView.as_view(), name="membre-mot-de-passe"),
    path("mot-de-passe/oubli/", views.OubliView.as_view(), name="membre-oubli"),
    path("mot-de-passe/reinitialiser/", views.ReinitialisationView.as_view(), name="membre-reinitialiser"),
]
