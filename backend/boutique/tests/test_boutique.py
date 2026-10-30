import hashlib
import hmac
import json
import time
from pathlib import Path
from datetime import date, timedelta
from decimal import Decimal
from types import SimpleNamespace

import pytest
import stripe
from django.core import mail
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.files.storage import storages
from django.utils import timezone

from boutique import paiement
from boutique.models import Achat, Artiste, Oeuvre, Piste, ProduitArtisanal
from boutique.releve import bimestre, bimestres_recents, libelle, releve_csv
from dons.models import Don

SECRET = "whsec_test_botf"


@pytest.fixture(autouse=True)
def reglages(db, settings, tmp_path, monkeypatch):
    settings.STRIPE_WEBHOOK_SECRET = SECRET
    settings.FRONTEND_URL = "https://site.exemple"
    settings.API_URL = "https://api.exemple"
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    settings.MEDIA_ROOT = tmp_path / "media"
    settings.STORAGES = {
        **settings.STORAGES,
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage", "OPTIONS": {"location": tmp_path / "media"}},
        "prive": {"BACKEND": "django.core.files.storage.FileSystemStorage", "OPTIONS": {"location": tmp_path / "prive", "base_url": None}},
    }
    # Le stockage d'un FileField est résolu au chargement du modèle : on le remplace pour la durée du test.
    monkeypatch.setattr(Oeuvre._meta.get_field("fichier"), "storage", storages["prive"])
    cache.clear()


@pytest.fixture
def album(db):
    artiste = Artiste.objects.create(nom="Dindèndi", slug="dindendi", instrument="harpe sacrée (ngombi)", publie=True)
    oeuvre = Oeuvre.objects.create(
        artiste=artiste, titre="Azi Pègna", slug="azi-pegna", prix=Decimal("20"), pochette="boutique/pochettes/azi.jpg", publie=True
    )
    oeuvre.fichier.save("azi-pegna.zip", ContentFile(b"ZIP-ALBUM"))
    Piste.objects.create(oeuvre=oeuvre, numero=2, titre="Deuxième")
    Piste.objects.create(oeuvre=oeuvre, numero=1, titre="Première")
    return oeuvre


@pytest.fixture
def sessions(monkeypatch):
    envoyes = []

    def creer(params):
        envoyes.append(params)
        return SimpleNamespace(id=f"cs_achat_{len(envoyes)}", url=f"https://checkout.stripe.com/c/pay/cs_achat_{len(envoyes)}")

    monkeypatch.setattr(paiement, "client", lambda: SimpleNamespace(v1=SimpleNamespace(checkout=SimpleNamespace(sessions=SimpleNamespace(create=creer)))))
    return envoyes


def acheter(api, **champs):
    formulaire = {"oeuvre": "azi-pegna", "email": "melomane@exemple.org", "nom": "Mélo", "renonce_retractation": True, **champs}
    return api.post("/api/boutique/achats/", formulaire, format="json")


def envoyer_webhook(api, type_, objet):
    contenu = json.dumps({"id": "evt_test", "type": type_, "created": int(time.time()), "data": {"object": objet}})
    horodatage = int(time.time())
    signature = hmac.new(SECRET.encode(), f"{horodatage}.{contenu}".encode(), hashlib.sha256).hexdigest()
    return api.post("/api/stripe/webhook/", contenu, content_type="application/json", HTTP_STRIPE_SIGNATURE=f"t={horodatage},v1={signature}")


def session_payee(achat):
    return {
        "id": achat.stripe_session_id, "mode": "payment", "payment_status": "paid", "amount_total": 2000,
        "payment_intent": "pi_achat", "metadata": {"achat_id": str(achat.pk)},
    }


@pytest.fixture
def achat_paye(api, album, sessions, django_capture_on_commit_callbacks):
    acheter(api)
    achat = Achat.objects.get()
    with django_capture_on_commit_callbacks(execute=True):
        envoyer_webhook(api, "checkout.session.completed", session_payee(achat))
    achat.refresh_from_db()
    return achat


@pytest.mark.django_db
def test_catalogue_ne_montre_que_le_publie_avec_les_morceaux_dans_l_ordre(api, album):
    Oeuvre.objects.create(artiste=album.artiste, titre="Inédit", slug="inedit")

    oeuvres = api.get("/api/boutique/oeuvres/").json()
    artiste = api.get("/api/boutique/artistes/dindendi/").json()

    assert [o["slug"] for o in oeuvres] == ["azi-pegna"]
    assert [p["titre"] for p in oeuvres[0]["pistes"]] == ["Première", "Deuxième"]
    assert oeuvres[0]["en_vente"] is True
    assert "fichier" not in oeuvres[0]
    assert [o["slug"] for o in artiste["oeuvres"]] == ["azi-pegna"]


@pytest.mark.django_db
def test_oeuvre_publiee_sans_fichier_ni_prix_refusee_par_l_admin(album):
    oeuvre = Oeuvre(artiste=album.artiste, titre="Sans fichier", slug="sans-fichier", publie=True)

    with pytest.raises(ValidationError) as erreur:
        oeuvre.full_clean()

    assert {"prix", "fichier", "pochette"} <= set(erreur.value.message_dict)


@pytest.mark.django_db
def test_oeuvre_vendue_ailleurs_publiable_sans_fichier_ni_prix_mais_pas_en_vente_sur_le_site(api, album):
    oeuvre = Oeuvre.objects.create(
        artiste=album.artiste, titre="Ailleurs", slug="ailleurs", pochette="boutique/pochettes/a.jpg",
        lien_achat="https://boutique.exemple/ailleurs", publie=True, ordre=1,
    )
    oeuvre.clean()  # les validateurs de fichiers ouvriraient la pochette, absente ici

    resultat = api.get("/api/boutique/oeuvres/ailleurs/").json()

    assert resultat["en_vente"] is False
    assert resultat["lien_achat"] == "https://boutique.exemple/ailleurs"


@pytest.mark.django_db
def test_produit_artisanal_ne_s_ouvre_a_la_vente_qu_avec_prix_et_lien(api):
    produit = ProduitArtisanal(nom="Pagne n° 1", slug="pagne-1", photo="boutique/artisanat/p1.jpg", disponible=True)
    with pytest.raises(ValidationError) as erreur:
        produit.clean()
    assert "disponible" in erreur.value.message_dict

    produit.disponible = False
    produit.publie = True
    produit.save()
    ProduitArtisanal.objects.create(nom="Brouillon", slug="brouillon", photo="boutique/artisanat/p2.jpg")

    resultats = api.get("/api/boutique/artisanat/").json()

    assert [p["slug"] for p in resultats] == ["pagne-1"]
    assert resultats[0]["disponible"] is False


@pytest.mark.django_db
def test_achat_ouvre_un_paiement_stripe_au_prix_de_l_oeuvre(api, album, sessions):
    reponse = acheter(api, langue="es", montant="0.01")

    assert reponse.status_code == 201
    achat = Achat.objects.get()
    assert (achat.montant, achat.statut, achat.langue) == (Decimal("20"), Achat.Statut.EN_ATTENTE, "es")
    assert achat.renonciation_retractation_le is not None
    params = sessions[0]
    assert params["line_items"][0]["price_data"]["unit_amount"] == 2000
    assert params["line_items"][0]["price_data"]["product_data"]["name"] == "Azi Pègna – Dindèndi"
    assert params["metadata"] == {"achat_id": str(achat.pk)}
    assert params["success_url"] == "https://site.exemple/es/boutique/merci?session_id={CHECKOUT_SESSION_ID}"


@pytest.mark.django_db
def test_achat_refuse_sans_renonciation_au_droit_de_retractation(api, album, sessions):
    assert acheter(api, renonce_retractation=False).status_code == 400
    assert not sessions


@pytest.mark.django_db
def test_achat_refuse_si_l_oeuvre_n_est_pas_en_vente(api, album, sessions):
    album.fichier.delete()

    assert acheter(api).status_code == 400
    assert not Achat.objects.exists()


@pytest.mark.django_db
def test_stripe_indisponible_ne_laisse_pas_d_achat_orphelin(api, album, monkeypatch):
    def panne(achat):
        raise stripe.APIConnectionError("réseau")

    monkeypatch.setattr(paiement, "creer_session_checkout", panne)

    assert acheter(api).status_code == 503
    assert not Achat.objects.exists()


@pytest.mark.django_db
def test_paiement_confirme_envoie_le_lien_une_seule_fois(api, achat_paye, django_capture_on_commit_callbacks):
    with django_capture_on_commit_callbacks(execute=True):
        envoyer_webhook(api, "checkout.session.completed", session_payee(achat_paye))

    assert achat_paye.statut == Achat.Statut.PAYE
    assert len(mail.outbox) == 1
    assert mail.outbox[0].to == ["melomane@exemple.org"]
    assert f"https://api.exemple/api/boutique/telechargement/{achat_paye.jeton}/" in mail.outbox[0].body
    assert achat_paye.lien_envoye_le is not None


@pytest.mark.django_db
def test_page_merci_donne_le_lien_seulement_apres_paiement(api, album, sessions):
    acheter(api)
    achat = Achat.objects.get()

    avant = api.get(f"/api/boutique/achats/{achat.stripe_session_id}/").json()
    envoyer_webhook(api, "checkout.session.completed", session_payee(achat))
    apres = api.get(f"/api/boutique/achats/{achat.stripe_session_id}/").json()

    assert (avant["statut"], avant["telechargement_url"]) == ("en_attente", None)
    assert apres["statut"] == "paye"
    assert apres["telechargement_url"].endswith(f"/api/boutique/telechargement/{achat.jeton}/")
    assert apres["telechargements_restants"] == 5


@pytest.mark.django_db
def test_telechargement_delivre_le_fichier_et_compte(api, achat_paye):
    reponse = api.get(f"/api/boutique/telechargement/{achat_paye.jeton}/")

    assert reponse.status_code == 200
    assert b"".join(reponse.streaming_content) == b"ZIP-ALBUM"
    assert 'filename="dindendi-azi-pegna.zip"' in reponse["Content-Disposition"]
    achat_paye.refresh_from_db()
    assert achat_paye.telechargements == 1


@pytest.mark.django_db
def test_telechargement_limite_en_nombre_et_en_duree(api, achat_paye, settings):
    Achat.objects.filter(pk=achat_paye.pk).update(telechargements=settings.BOUTIQUE_TELECHARGEMENTS_MAX)
    assert api.get(f"/api/boutique/telechargement/{achat_paye.jeton}/").status_code == 410

    Achat.objects.filter(pk=achat_paye.pk).update(telechargements=0, paye_le=timezone.now() - timedelta(days=8))
    assert api.get(f"/api/boutique/telechargement/{achat_paye.jeton}/").status_code == 410


@pytest.mark.django_db
def test_aucun_telechargement_sans_paiement_ni_apres_remboursement(api, album, sessions):
    acheter(api)
    achat = Achat.objects.get()
    assert api.get(f"/api/boutique/telechargement/{achat.jeton}/").status_code == 404

    envoyer_webhook(api, "checkout.session.completed", session_payee(achat))
    envoyer_webhook(api, "charge.refunded", {"id": "ch_1", "payment_intent": "pi_achat", "metadata": {}})

    achat.refresh_from_db()
    assert achat.statut == Achat.Statut.REMBOURSE
    assert api.get(f"/api/boutique/telechargement/{achat.jeton}/").status_code == 404


@pytest.mark.django_db
def test_le_fichier_vendu_n_est_pas_dans_les_medias_publics(album, settings):
    assert not (settings.MEDIA_ROOT / album.fichier.name).exists()
    assert Path(album.fichier.path).is_relative_to(settings.STORAGES["prive"]["OPTIONS"]["location"])


@pytest.mark.django_db
def test_webhook_commun_ne_melange_pas_dons_et_achats(api, album, sessions):
    acheter(api)
    achat = Achat.objects.get()
    don = Don.objects.create(frequence="ponctuel", montant=Decimal("50"), email="don@exemple.org")

    envoyer_webhook(api, "checkout.session.completed", session_payee(achat))
    envoyer_webhook(api, "checkout.session.expired", {"id": "cs_don", "metadata": {"don_id": str(don.pk)}})

    achat.refresh_from_db()
    don.refresh_from_db()
    assert achat.statut == Achat.Statut.PAYE
    assert don.statut == Don.Statut.ABANDONNE
    assert not don.versements.exists()


@pytest.mark.parametrize("jour, attendu", [
    (date(2026, 1, 15), (date(2026, 1, 1), date(2026, 3, 1))),
    (date(2026, 4, 30), (date(2026, 3, 1), date(2026, 5, 1))),
    (date(2026, 12, 31), (date(2026, 11, 1), date(2027, 1, 1))),
])
def test_bimestres_des_releves(jour, attendu):
    assert bimestre(jour) == attendu


def test_bimestres_recents_remontent_dans_le_temps(monkeypatch):
    monkeypatch.setattr(timezone, "localdate", lambda: date(2026, 2, 10))

    assert [(d.isoformat(), libelle(d)) for d, _ in bimestres_recents(3)] == [
        ("2026-01-01", "janvier-février 2026"), ("2025-11-01", "novembre-décembre 2025"), ("2025-09-01", "septembre-octobre 2025"),
    ]


@pytest.mark.django_db
def test_releve_csv_totalise_par_artiste(album):
    commun = {"email": "a@exemple.org", "renonciation_retractation_le": timezone.now(), "paye_le": timezone.now()}
    Achat.objects.create(oeuvre=album, montant=Decimal("20"), statut=Achat.Statut.PAYE, **commun)
    Achat.objects.create(oeuvre=album, montant=Decimal("20"), statut=Achat.Statut.PAYE, **commun)

    contenu = releve_csv(Achat.objects.all(), "releve.csv").content.decode("utf-8-sig")

    assert "Dindèndi;Azi Pègna;" in contenu
    assert "Dindèndi;2;;;40,00" in contenu


@pytest.mark.django_db
def test_releve_csv_neutralise_les_formules_excel(album):
    Achat.objects.create(
        oeuvre=album, montant=Decimal("20"), statut=Achat.Statut.PAYE, email="=1+1@exemple.org",
        renonciation_retractation_le=timezone.now(), paye_le=timezone.now(),
    )

    contenu = releve_csv(Achat.objects.all(), "releve.csv").content.decode("utf-8-sig")

    assert ";'=1+1@exemple.org;" in contenu


@pytest.mark.django_db
def test_nouveau_lien_invalide_l_ancien(api, achat_paye, rf, monkeypatch):
    from django.contrib import admin as admin_django

    from boutique.admin import AchatAdmin

    ancien = achat_paye.jeton
    modele_admin = AchatAdmin(Achat, admin_django.site)
    monkeypatch.setattr(modele_admin, "message_user", lambda *args: None)

    modele_admin.renvoyer_lien(rf.post("/"), Achat.objects.all())

    achat_paye.refresh_from_db()
    assert achat_paye.jeton != ancien
    assert api.get(f"/api/boutique/telechargement/{ancien}/").status_code == 404
    assert api.get(f"/api/boutique/telechargement/{achat_paye.jeton}/").status_code == 200
    assert str(achat_paye.jeton) in mail.outbox[-1].body


@pytest.mark.django_db
def test_paiement_conteste_suspend_le_telechargement(api, achat_paye):
    litige = {"id": "dp_1", "charge": "ch_1", "payment_intent": "pi_achat"}

    envoyer_webhook(api, "charge.dispute.created", {**litige, "status": "needs_response"})
    achat_paye.refresh_from_db()
    assert achat_paye.statut == Achat.Statut.LITIGE
    assert api.get(f"/api/boutique/telechargement/{achat_paye.jeton}/").status_code == 404

    envoyer_webhook(api, "charge.dispute.closed", {**litige, "status": "won"})
    achat_paye.refresh_from_db()
    assert achat_paye.statut == Achat.Statut.PAYE

    envoyer_webhook(api, "charge.dispute.created", {**litige, "status": "needs_response"})
    envoyer_webhook(api, "charge.dispute.closed", {**litige, "status": "lost"})
    achat_paye.refresh_from_db()
    assert achat_paye.statut == Achat.Statut.REMBOURSE


@pytest.mark.django_db
def test_telechargement_limite_par_adresse_ip(api, achat_paye, monkeypatch):
    from boutique.views import LimiteTelechargement

    monkeypatch.setattr(LimiteTelechargement, "rate", "2/hour", raising=False)

    codes = [api.get(f"/api/boutique/telechargement/{achat_paye.jeton}/").status_code for _ in range(3)]

    assert codes == [200, 200, 429]


@pytest.mark.django_db
def test_bucket_prive_telechargement_par_adresse_signee(api, achat_paye, monkeypatch):
    stockage = Oeuvre._meta.get_field("fichier").storage
    demandes = []

    def url_signee(nom, parameters=None):
        demandes.append((nom, parameters))
        return "https://storage.googleapis.com/prive/azi-pegna.zip?X-Goog-Signature=abc"

    monkeypatch.setattr(stockage, "querystring_auth", True, raising=False)
    monkeypatch.setattr(stockage, "url", url_signee)

    reponse = api.get(f"/api/boutique/telechargement/{achat_paye.jeton}/")

    assert reponse.status_code == 302
    assert reponse["Location"].startswith("https://storage.googleapis.com/prive/")
    assert demandes[0][1] == {"response_disposition": 'attachment; filename="dindendi-azi-pegna.zip"'}
    assert "no-store" in reponse["Cache-Control"]
    achat_paye.refresh_from_db()
    assert achat_paye.telechargements == 1
