from decimal import Decimal

import pytest
from django.core.exceptions import ValidationError
from django.core.management import call_command

from actualites.models import Actualite
from boutique.models import Artiste, Oeuvre
from chiffres.models import ChiffreCle
from core.management.commands import importer_reprise
from core.management.commands.importer_reprise import meme_source
from plaidoyer.models import Jalon
from projets.models import Association
from ressources.models import Document
from temoignages.models import Declaration


@pytest.mark.django_db
def test_document_a_diffusion_bloquee_jamais_importe(monkeypatch):
    commande = importer_reprise.Command()
    commande.maj = commande.medias = True
    monkeypatch.setattr(commande, "telecharger", lambda url: pytest.fail("Le PDF bloqué ne doit pas être copié"))
    blocs = [d for d in importer_reprise.lire("documents.json") if d.get("diffusion_bloquee")]
    assert [d["slug"] for d in blocs] == ["rapport-porta-sophia-brevets-iboga"]
    monkeypatch.setattr(importer_reprise, "lire", lambda nom: blocs)
    assert commande.importer_documents() == {}
    assert not Document.objects.filter(slug="rapport-porta-sophia-brevets-iboga").exists()


@pytest.fixture
def reprise(db):
    # Sans --medias : aucun accès réseau.
    call_command("importer_reprise", verbosity=0)


def test_reprise_importe_tout_non_publie(reprise):
    assert Association.objects.count() == 15
    assert Actualite.objects.count() == 79
    assert ChiffreCle.objects.count() == 18
    assert Jalon.objects.count() == 5
    assert Artiste.objects.count() == 6
    assert Oeuvre.objects.count() == 5
    assert Declaration.objects.count() == 5
    for modele in (Association, Actualite, ChiffreCle, Jalon, Artiste, Oeuvre, Declaration):
        assert not modele.objects.publies().exists()


def test_reprise_relancee_ne_cree_pas_de_doublon_ni_n_ecrase_les_corrections(reprise):
    Association.objects.filter(slug="cacum").update(village="Mandilou (corrigé)")

    call_command("importer_reprise", verbosity=0)

    assert Association.objects.count() == 15
    assert Actualite.objects.count() == 79
    assert Association.objects.get(slug="cacum").village == "Mandilou (corrigé)"


def test_reprise_traduit_et_lie_les_contenus(reprise):
    a2e = Association.objects.get(slug="ebyeng-edzuameniene")
    assert a2e.presentation_fr.startswith("**Association Ebyeng Edzuameniene")
    assert a2e.presentation_en.startswith("**Ebyeng Edzuameniene Association")
    assert set(a2e.domaines.values_list("slug", flat=True)) >= {"agroforesterie-iboga", "apiculture"}

    decret = Jalon.objects.get(date_jalon="2026-05-22")
    assert decret.actualite.titre_fr.startswith("Décret historique sur l'iboga")

    titres = Actualite.objects.values_list("titre_en", flat=True)
    assert not any(t.endswith(("Ask ChatGPT", "4o")) for t in titres)


def test_reprise_integre_les_reponses_de_botf(reprise):
    yazo = Association.objects.get(slug="yazo-communaute")
    assert yazo.province.nom == "Moyen-Ogooué"
    assert yazo.a_une_position
    assert list(yazo.rites.values_list("slug", flat=True)) == ["bwete-dissumba"]

    a2e = Association.objects.get(slug="ebyeng-edzuameniene")
    assert "24 000" not in a2e.presentation_fr and "24,000" not in a2e.presentation_en
    assert not a2e.a_une_position  # deux points contradictoires sur l'ancienne carte

    presse = Actualite.objects.filter(type=Actualite.Type.PRESSE)
    assert not presse.filter(resume_fr="").exists()
    assert not presse.filter(acteurs_fr="").exists() and not presse.filter(enjeu_fr="").exists()
    assert Actualite.objects.get(slug__startswith="communique-addictions").contenu_fr
    assert Association.objects.get(slug="issika-okolassi").rites.filter(slug="bwete-missoko").exists()
    assert set(Declaration.objects.get(slug="iboga-voices-from-gabon").organisations.values_list("slug", flat=True)) == {
        "yazo-communaute", "maghanga-ma-nzambe"
    }
    mission = Jalon.objects.get(date_jalon="2026-10-17")
    assert mission.statut == Jalon.Statut.ATTEINT
    assert mission.actualite.date_debut is not None


def test_association_sans_province_ne_peut_pas_etre_publiee(reprise):
    yazo = Association.objects.get(slug="yazo-communaute")
    yazo.province = None
    yazo.publie = True

    with pytest.raises(ValidationError) as erreur:
        yazo.full_clean()

    assert "province" in erreur.value.message_dict


def test_rapport_liste_les_points_a_valider(db, tmp_path):
    chemin = tmp_path / "A_VALIDER.md"

    call_command("importer_reprise", rapport=str(chemin), verbosity=0)

    texte = chemin.read_text(encoding="utf-8")
    assert "Dates à confirmer" in texte
    assert "carte 37" in texte
    assert "## Boutique musicale" in texte


def test_meme_source_ignore_suffixe_et_troncature_de_django():
    source = "IBOGA-Gabons-Last-Window-for-Economic-Sovereignty-by-Yann-GUIGNON-Blessings-Of-The-Forest-1.pdf"
    assert meme_source("documents/2026/IBOGA-Gabons-Last-Window-for-Economic-Sovereignty-by-Yann-GUIGNON-Blessin_WliX0jZ.pdf", source)
    assert not meme_source("documents/2026/Rapport_Impact-strategique_FR.pdf", "Rapport_Impact-strategique_EN.pdf")
    assert meme_source("associations/photos/yazo-1_AbC1234.jpg", "yazo-1.jpg")
    assert not meme_source("associations/photos/yazo-1.jpg", "yazo-10.jpg")
    assert meme_source(
        "associations/photos/Comptage-dargent-de-20-kg-diboga-de-TerragnosisA2EEbyen_vj7p6ym.JPG-1024x768.jpg",
        "Comptage-dargent-de-20-kg-diboga-de-TerragnosisA2EEbyeng25-07-2019.JPG-1024x768.jpg",
    )


def test_reprise_de_la_boutique_garde_prix_et_liens_gstore(reprise):
    album = Oeuvre.objects.select_related("artiste__rite").get(slug="azi-pegna")
    titre = Oeuvre.objects.get(slug="ibogaine-roots")

    assert (album.prix, album.type, album.artiste.rite.slug) == (Decimal("20.00"), "album", "bwete-dissumba")
    assert album.lien_gstore.startswith("https://gstoremusic.com/")
    assert (titre.prix, titre.type, titre.artiste.genre) == (Decimal("4.99"), "titre", "contemporain")
    assert not album.en_vente  # fichier vendu à déposer dans l'admin
