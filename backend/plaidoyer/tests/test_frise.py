import datetime

import pytest

from plaidoyer.models import Jalon
from ressources.models import Document


@pytest.mark.django_db
def test_frise_ordonnee_du_plus_ancien_au_plus_recent(api):
    Jalon.objects.create(titre="Décret n°0239", date_jalon=datetime.date(2026, 5, 22), publie=True)
    Jalon.objects.create(titre="Statut d'observateur OMPI", date_jalon=datetime.date(2025, 5, 1), precision_date="mois", publie=True)
    Jalon.objects.create(titre="Jalon en préparation", date_jalon=datetime.date(2026, 9, 1), publie=False)

    titres = [j["titre"] for j in api.get("/api/jalons/").json()]

    assert titres == ["Statut d'observateur OMPI", "Décret n°0239"]


@pytest.mark.django_db
def test_lien_vers_un_document_non_publie_masque(api):
    document = Document.objects.create(
        titre="Note au CESEC", slug="note-cesec", fichier="documents/note.pdf", categorie="position", annee=2026, publie=False
    )
    Jalon.objects.create(titre="Note au CESEC", date_jalon=datetime.date(2026, 7, 15), document=document, publie=True)

    assert api.get("/api/jalons/").json()[0]["document"] is None

    document.publie = True
    document.save()

    assert api.get("/api/jalons/").json()[0]["document"] == {"titre": "Note au CESEC", "slug": "note-cesec"}
