"""
Relevé des ventes pour les reversements aux artistes, établi tous les deux mois (choix de BOTF, 22/10/2026).
Les montants sont ceux payés par les acheteurs, avant les frais Stripe.
"""

import csv
from collections import defaultdict
from datetime import date

from django.http import HttpResponse
from django.utils import timezone

MOIS = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre")


def bimestre(jour: date):
    """(début, fin exclue) du bimestre contenant ce jour : janvier-février, mars-avril…"""
    premier_mois = jour.month - (jour.month - 1) % 2
    debut = date(jour.year, premier_mois, 1)
    fin = date(jour.year + (premier_mois == 11), (premier_mois + 1) % 12 + 1, 1)
    return debut, fin


def bimestres_recents(nombre=6):
    debut, _ = bimestre(timezone.localdate())
    resultat = []
    for _ in range(nombre):
        resultat.append(bimestre(debut))
        debut = date(debut.year - (debut.month == 1), (debut.month - 3) % 12 + 1, 1)
    return resultat


def libelle(debut: date):
    return f"{MOIS[debut.month - 1]}-{MOIS[debut.month]} {debut.year}"


# Débuts de cellule qu'Excel interprète comme une formule (dont tabulation et retour chariot).
FORMULE = ("=", "+", "-", "@", chr(9), chr(13))


def texte(valeur):
    """
    Texte sûr pour Excel : une cellule qui commence par =, +, - ou @ serait lue comme une formule.
    L'e-mail de l'acheteur est saisi librement sur le site, d'où l'apostrophe qui la neutralise.
    """
    valeur = str(valeur)
    return f"'{valeur}" if valeur[:1] in FORMULE else valeur


def releve_csv(achats, nom_fichier):
    """Une ligne par vente, puis le total à reverser par artiste. Séparateur « ; » pour Excel en français."""
    reponse = HttpResponse(content_type="text/csv; charset=utf-8")
    reponse["Content-Disposition"] = f'attachment; filename="{nom_fichier}"'
    reponse.write("﻿")
    ecrire = csv.writer(reponse, delimiter=";").writerow
    ecrire(["Artiste", "Œuvre", "Date de paiement", "Acheteur", "Montant (€)"])
    totaux = defaultdict(lambda: [0, 0])
    for achat in achats.select_related("oeuvre__artiste").order_by("oeuvre__artiste__nom", "paye_le"):
        artiste = achat.oeuvre.artiste.nom
        ligne = [artiste, achat.oeuvre.titre, timezone.localtime(achat.paye_le).strftime("%d/%m/%Y"), achat.email]
        ecrire([texte(v) for v in ligne] + [f"{achat.montant:.2f}".replace(".", ",")])
        totaux[artiste][0] += 1
        totaux[artiste][1] += achat.montant
    ecrire([])
    ecrire(["Total par artiste", "Ventes", "", "", "Montant (€)"])
    for artiste, (ventes, montant) in totaux.items():
        ecrire([texte(artiste), ventes, "", "", f"{montant:.2f}".replace(".", ",")])
    return reponse
