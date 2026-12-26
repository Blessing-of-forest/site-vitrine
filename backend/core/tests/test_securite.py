from datetime import timedelta
from decimal import Decimal
from types import SimpleNamespace

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.management import call_command
from django.utils import timezone
from django_otp.oath import TOTP
from django_otp.plugins.otp_totp.models import TOTPDevice

from boutique.models import Achat, Artiste, Oeuvre
from core.securite import ip_client
from core.validators import IMAGE, PDF
from dons.models import Don

MOT_DE_PASSE = "un-mot-de-passe-solide-2026"


@pytest.fixture
def equipe(db):
    return get_user_model().objects.create_superuser("equipe-botf", "equipe@exemple.org", MOT_DE_PASSE)


def connexion(client, utilisateur, mot_de_passe=MOT_DE_PASSE, code=""):
    return client.post("/admin/login/", {"username": utilisateur, "password": mot_de_passe, "otp_token": code})


def code_du_moment(appareil):
    return f"{TOTP(appareil.bin_key, appareil.step, appareil.t0, appareil.digits, appareil.drift).token():06d}"


@pytest.mark.parametrize("proxies, attendu", [(0, "10.0.0.1"), (1, "203.0.113.7")])
def test_ip_reelle_derriere_nginx_sans_faire_confiance_aux_adresses_inventees(settings, proxies, attendu):
    settings.NUM_PROXIES = proxies
    requete = SimpleNamespace(META={"REMOTE_ADDR": "10.0.0.1", "HTTP_X_FORWARDED_FOR": "1.2.3.4, 203.0.113.7"})

    assert ip_client(requete) == attendu


def test_admin_exige_le_code_de_l_application(client, equipe):
    appareil = TOTPDevice.objects.create(user=equipe, name="Téléphone", confirmed=True)

    sans_code = connexion(client, "equipe-botf")
    avec_code = connexion(client, "equipe-botf", code=code_du_moment(appareil))

    assert sans_code.status_code == 200  # formulaire réaffiché
    assert avec_code.status_code == 302
    assert client.get("/admin/").status_code == 200


def test_commande_d_activation_de_la_double_authentification(equipe, capsys):
    call_command("activer_double_auth", "equipe-botf")

    assert TOTPDevice.objects.filter(user=equipe, confirmed=True).count() == 1
    assert "otpauth://totp/" in capsys.readouterr().out
    with pytest.raises(Exception):
        call_command("activer_double_auth", "equipe-botf")
    call_command("activer_double_auth", "equipe-botf", remplacer=True)
    assert TOTPDevice.objects.filter(user=equipe).count() == 1


def test_compte_bloque_apres_cinq_mots_de_passe_errones(client, equipe):
    appareil = TOTPDevice.objects.create(user=equipe, name="Téléphone", confirmed=True)
    for _ in range(5):
        connexion(client, "equipe-botf", mot_de_passe="mauvais")

    reponse = connexion(client, "equipe-botf", code=code_du_moment(appareil))

    assert reponse.status_code == 429
    assert client.get("/admin/").status_code == 302  # toujours pas connecté


@pytest.mark.django_db
def test_redaction_ne_voit_pas_les_donateurs():
    redaction = Group.objects.get(name="Rédaction").permissions.values_list("codename", flat=True)
    tresorerie = Group.objects.get(name="Trésorerie").permissions.values_list("codename", flat=True)

    assert "change_actualite" in redaction
    assert not {"view_don", "view_achat"} & set(redaction)
    assert {"view_don", "view_achat"} <= set(tresorerie)
    assert "change_actualite" not in tresorerie


@pytest.mark.parametrize("nom, validateurs", [("logo.svg", IMAGE), ("page.html", IMAGE), ("rapport.exe", PDF)])
def test_format_de_fichier_refuse(nom, validateurs):
    with pytest.raises(ValidationError):
        for valider in validateurs:
            valider(ContentFile(b"x", name=nom))


def test_fichier_trop_lourd_refuse(settings):
    settings.TAILLE_MAX_DOCUMENT = 1
    lourd = ContentFile(b"x" * (2 * 1024 * 1024), name="rapport.pdf")

    with pytest.raises(ValidationError, match="trop lourd"):
        for valider in PDF:
            valider(lourd)


@pytest.mark.django_db
def test_documentation_de_l_api_reservee_a_l_equipe_en_production(api):
    assert api.get("/api/schema/").status_code in (401, 403)


@pytest.mark.django_db
def test_purge_des_paiements_jamais_aboutis(settings):
    vieux = timezone.now() - timedelta(days=settings.DONNEES_NON_PAYEES_JOURS + 1)
    abandonne = Don.objects.create(frequence="ponctuel", montant=Decimal("20"), email="a@exemple.org", statut=Don.Statut.ABANDONNE)
    paye = Don.objects.create(frequence="ponctuel", montant=Decimal("20"), email="b@exemple.org", statut=Don.Statut.PAYE)
    recent = Don.objects.create(frequence="ponctuel", montant=Decimal("20"), email="c@exemple.org")
    oeuvre = Oeuvre.objects.create(artiste=Artiste.objects.create(nom="A", slug="a"), titre="T", slug="t", prix=Decimal("20"))
    achat = Achat.objects.create(oeuvre=oeuvre, montant=Decimal("20"), email="d@exemple.org", renonciation_retractation_le=timezone.now())
    Don.objects.filter(pk__in=(abandonne.pk, paye.pk)).update(cree_le=vieux)
    Achat.objects.filter(pk=achat.pk).update(cree_le=vieux)

    call_command("purger_donnees_personnelles")

    assert set(Don.objects.values_list("pk", flat=True)) == {paye.pk, recent.pk}
    assert not Achat.objects.exists()


@pytest.mark.django_db
def test_api_refuse_le_mot_de_passe_seul_sans_double_authentification(api, equipe):
    import base64

    identifiants = base64.b64encode(f"equipe-botf:{MOT_DE_PASSE}".encode()).decode()

    assert api.get("/api/schema/", HTTP_AUTHORIZATION=f"Basic {identifiants}").status_code in (401, 403)


REGLAGES_PRODUCTION = {
    "DEBUG": False, "ADMIN_URL": "gestion-botf-7k2/", "NUM_PROXIES": 1, "ADMIN_DOUBLE_AUTH": True,
    "STRIPE_SECRET_KEY": "rk_live_x", "STRIPE_PUBLISHABLE_KEY": "pk_live_x", "STRIPE_WEBHOOK_SECRET": "whsec_x",
    "FRONTEND_URL": "https://blessingsoftheforest.org", "API_URL": "https://api.blessingsoftheforest.org",
    "ADMINS": [("Tech", "tech@exemple.org")], "GS_BUCKET_NAME": "botf-medias",
    "EMAIL_BACKEND": "django.core.mail.backends.smtp.EmailBackend", "SIGNALEMENT_EMAIL": "veille@exemple.org",
}


def test_production_bien_reglee_demarre(settings):
    from core.checks import reglages_de_production

    for nom, valeur in REGLAGES_PRODUCTION.items():
        setattr(settings, nom, valeur)

    assert reglages_de_production(None) == []


def test_production_mal_reglee_refuse_de_demarrer(settings):
    from core.checks import reglages_de_production

    for nom, valeur in REGLAGES_PRODUCTION.items():
        setattr(settings, nom, valeur)
    settings.ADMIN_URL = "admin/"
    settings.NUM_PROXIES = 0
    settings.STRIPE_WEBHOOK_SECRET = ""
    settings.API_URL = "http://api.blessingsoftheforest.org"

    assert {e.id for e in reglages_de_production(None)} == {"botf.E001", "botf.E002", "botf.E004", "botf.E005"}


def test_demo_figee_se_passe_de_cloud_storage_et_d_e_mails(settings):
    from core.checks import reglages_de_production

    for nom, valeur in REGLAGES_PRODUCTION.items():
        setattr(settings, nom, valeur)
    settings.GS_BUCKET_NAME = ""
    settings.EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
    assert {e.id for e in reglages_de_production(None)} == {"botf.E007", "botf.E008"}

    settings.DEMO_FIGEE = True
    assert reglages_de_production(None) == []


def test_rien_n_est_exige_en_local(settings):
    from core.checks import reglages_de_production

    settings.DEBUG = True
    settings.ADMIN_URL = "admin/"

    assert reglages_de_production(None) == []


@pytest.mark.django_db
def test_purge_des_signatures_refusees(settings):
    from charte.models import Signataire

    commun = {"pays": "Gabon", "categorie": "autre", "nom_contact": "X", "email": "x@exemple.org"}
    ancienne = Signataire.objects.create(organisation="Ancienne", statut=Signataire.Statut.REFUSE, **commun)
    recente = Signataire.objects.create(organisation="Récente", statut=Signataire.Statut.REFUSE, **commun)
    validee = Signataire.objects.create(organisation="Validée", statut=Signataire.Statut.VALIDE, **commun)
    vieux = timezone.now() - timedelta(days=settings.SIGNATURES_REFUSEES_JOURS + 1)
    Signataire.objects.filter(pk__in=(ancienne.pk, validee.pk)).update(date_refus=vieux, date_signature=vieux)
    Signataire.objects.filter(pk=validee.pk).update(date_refus=None)

    call_command("purger_donnees_personnelles")

    assert set(Signataire.objects.values_list("organisation", flat=True)) == {"Récente", "Validée"}
    assert recente.date_refus is not None


@pytest.mark.django_db
def test_anonymisation_apres_la_duree_comptable(settings):
    from dons.models import Versement

    tres_vieux = timezone.now() - timedelta(days=365 * settings.DONNEES_COMPTABLES_ANS + 1)
    ancien = Don.objects.create(frequence="ponctuel", montant=Decimal("20"), nom="Ancien", email="a@exemple.org", statut=Don.Statut.PAYE)
    Versement.objects.create(don=ancien, montant=Decimal("20"), stripe_reference="pi_ancien", paye_le=tres_vieux)
    mensuel = Don.objects.create(frequence="mensuel", montant=Decimal("10"), nom="Fidèle", email="m@exemple.org", statut=Don.Statut.ACTIF)
    resilie = Don.objects.create(frequence="mensuel", montant=Decimal("10"), nom="Récent", email="r@exemple.org", statut=Don.Statut.RESILIE)
    Versement.objects.create(don=resilie, montant=Decimal("10"), stripe_reference="in_recent", paye_le=timezone.now())
    oeuvre = Oeuvre.objects.create(artiste=Artiste.objects.create(nom="A", slug="a"), titre="T", slug="t", prix=Decimal("20"))
    achat = Achat.objects.create(
        oeuvre=oeuvre, montant=Decimal("20"), nom="Mélo", email="d@exemple.org", statut=Achat.Statut.PAYE, renonciation_retractation_le=timezone.now()
    )
    Don.objects.filter(pk__in=(ancien.pk, mensuel.pk, resilie.pk)).update(cree_le=tres_vieux)
    Achat.objects.filter(pk=achat.pk).update(cree_le=tres_vieux)

    call_command("purger_donnees_personnelles")

    ancien.refresh_from_db()
    achat.refresh_from_db()
    assert (ancien.nom, ancien.email, ancien.montant) == ("", "", Decimal("20"))
    assert ancien.versements.count() == 1
    assert Don.objects.get(pk=mensuel.pk).email == "m@exemple.org"
    assert Don.objects.get(pk=resilie.pk).email == "r@exemple.org"
    assert (achat.nom, achat.email, achat.montant) == ("", "", Decimal("20"))


def codes_affiches(sortie):
    return [ligne.strip() for ligne in sortie.splitlines() if ligne.startswith("  ") and len(ligne.strip()) == 8]


def test_code_de_secours_remplace_le_telephone_une_seule_fois(client, equipe, capsys):
    from django.test import Client

    call_command("activer_double_auth", "equipe-botf")
    codes = codes_affiches(capsys.readouterr().out)

    assert len(codes) == 10
    assert connexion(client, "equipe-botf", code=codes[0]).status_code == 302
    assert connexion(Client(), "equipe-botf", code=codes[0]).status_code == 200  # déjà utilisé


def test_le_telephone_fonctionne_toujours_avec_les_codes_de_secours(client, equipe, capsys):
    call_command("activer_double_auth", "equipe-botf")
    appareil = TOTPDevice.objects.get(user=equipe)

    assert connexion(client, "equipe-botf", code=code_du_moment(appareil)).status_code == 302


def test_nouveaux_codes_de_secours_invalident_les_anciens(equipe, capsys):
    from django.test import Client

    call_command("activer_double_auth", "equipe-botf")
    anciens = codes_affiches(capsys.readouterr().out)
    call_command("activer_double_auth", "equipe-botf", "--codes-secours")
    nouveaux = codes_affiches(capsys.readouterr().out)

    assert TOTPDevice.objects.filter(user=equipe).count() == 1
    assert connexion(Client(), "equipe-botf", code=anciens[0]).status_code == 200
    assert connexion(Client(), "equipe-botf", code=nouveaux[0]).status_code == 302


@pytest.mark.django_db
def test_politique_de_contenu_sur_l_api_et_l_admin(api, client):
    json_ = api.get("/api/chiffres/")
    page = client.get("/admin/login/")

    assert json_["Content-Security-Policy"].startswith("default-src 'none'")
    assert "script-src 'self';" in page["Content-Security-Policy"]
    assert "frame-ancestors 'none'" in page["Content-Security-Policy"]


@pytest.mark.parametrize("adresse", [
    "/admin/", "/admin/actualites/actualite/add/", "/admin/projets/association/add/", "/admin/boutique/oeuvre/add/",
    "/admin/boutique/achat/", "/admin/temoignages/temoignage/add/", "/admin/charte/signataire/", "/api/docs/",
])
def test_aucun_script_en_ligne_que_la_politique_bloquerait(client, equipe, adresse):
    import re

    appareil = TOTPDevice.objects.create(user=equipe, name="Téléphone", confirmed=True)
    connexion(client, "equipe-botf", code=code_du_moment(appareil))

    page = client.get(adresse)
    html = page.content.decode()

    assert page.status_code == 200
    assert not re.findall(r"<script(?![^>]*\bsrc=)(?![^>]*application/json)[^>]*>\s*\S", html)
    assert not re.findall(r"\son[a-z]+=\"", html)
    assert "javascript:" not in html
