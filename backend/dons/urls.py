from django.urls import path

from . import views

urlpatterns = [
    path("dons/", views.CreerDonView.as_view(), name="creer-don"),
    path("dons/configuration/", views.configuration, name="configuration-dons"),
]
