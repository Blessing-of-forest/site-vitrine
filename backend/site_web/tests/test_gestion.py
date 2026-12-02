import io

import pytest
from django.contrib.admin.models import LogEntry
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django_otp.oath import TOTP
from django_otp.plugins.otp_totp.models import TOTPDevice
from PIL import Image
from rest_framework.test import APIClient

from actualites.models import Actualite
from charte.models import Signataire
from site_web.models import Contenu, Media, Revision

MOT_DE_PASSE = "un-mot-de-passe-solide-2026"


def code_du_moment(appareil):
    return f"{TOTP(appareil.bin_key, appareil.step, appareil.t0, appareil.digits, appareil.drift).token():06d}"


@pytest.fixture(autouse=True)
def reglages(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path / "media"
    settings.STORAGES = {**settings.STORAGES, "default": {"BACKEND": "django.core.files.storage.FileSystemStorage", "OPTIONS": {"location": tmp_path / "media"}}}
    cache.clear()


def compte(nom, groupe=None, administrateur=False):
    Utilisateur = get_user_model()
    if administrateur:
        utilisateur = Utilisateur.objects.create_superuser(nom, f"{nom}@exemple.org", MOT_DE_PASSE)
    else:
        utilisateur = Utilisateur.objects.create_user(nom, f"{nom}@exemple.org", MOT_DE_PASSE, is_staff=True)
    if groupe:
        utilisateur.groups.add(Group.objects.get(name=groupe))
    appareil = TOTPDevice.objects.create(user=utilisateur, name="Téléphone", confirmed=True)
    return utilisateur, appareil


def client_connecte(nom, groupe=None, administrateur=False):
    utilisateur, appareil = compte(nom, groupe, administrateur)
    client = APIClient(enforce_csrf_checks=True)
    client.get("/api/gestion/session/")
    jeton = client.cookies["csrftoken"].value
    reponse = client.post(
        "/api/gestion/connexion/", {"identifiant": nom, "mot_de_passe": MOT_DE_PASSE, "code": code_du_moment(appareil)}, format="json", HTTP_X_CSRFTOKEN=jeton
    )
    assert reponse.status_code == 200, reponse.content
    client.credentials(HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value)
    return client


def image_png(nom="photo.png"):
    tampon = io.BytesIO()
    Image.new("RGB", (40, 30), "green").save(tampon, "PNG")
    return SimpleUploadedFile(nom, tampon.getvalue(), content_type="image/png")


@pytest.mark.django_db
def test_connexion_exige_le_code_de_l_application_et_le_jeton_csrf():
    utilisateur, appareil = compte("redactrice", "Rédaction")
    client = APIClient(enforce_csrf_checks=True)

    sans_csrf = client.post("/api/gestion/connexion/", {"identifiant": "redactrice", "mot_de_passe": MOT_DE_PASSE}, format="json")
    client.get("/api/gestion/session/")
    jeton = client.cookies["csrftoken"].value
    sans_code = client.post("/api/gestion/connexion/", {"identifiant": "redactrice", "mot_de_passe": MOT_DE_PASSE}, format="json", HTTP_X_CSRFTOKEN=jeton)
    avec_code = client.post(
        "/api/gestion/connexion/",
        {"identifiant": "redactrice", "mot_de_passe": MOT_DE_PASSE, "code": code_du_moment(appareil)},
        format="json",
        HTTP_X_CSRFTOKEN=jeton,
    )

    assert sans_csrf.status_code == 403
    assert sans_code.status_code == 400 and sans_code.json()["code_requis"]
    assert avec_code.status_code == 200 and avec_code.json()["connecte"]
    assert "actualites.change_actualite" in avec_code.json()["utilisateur"]["permissions"]


@pytest.mark.django_db
def test_api_de_gestion_fermee_sans_connexion_et_aux_comptes_hors_equipe():
    anonyme = APIClient()
    visiteur = get_user_model().objects.create_user("visiteur", "v@exemple.org", MOT_DE_PASSE)
    connecte_hors_equipe = APIClient()
    connecte_hors_equipe.force_authenticate(visiteur)

    for client in (anonyme, connecte_hors_equipe):
        assert client.get("/api/gestion/modeles/actualites.actualite/").status_code in (401, 403)
        assert client.get("/api/gestion/menu/").status_code in (401, 403)


@pytest.mark.django_db
def test_menu_et_description_suivent_les_droits_du_groupe():
    tresorerie = client_connecte("tresoriere", "Trésorerie")
    redaction = client_connecte("redacteur", "Rédaction")

    menu_tresorerie = {m["cle"] for r in tresorerie.get("/api/gestion/menu/").json()["rubriques"] for m in r["modeles"]}
    menu_redaction = {m["cle"] for r in redaction.get("/api/gestion/menu/").json()["rubriques"] for m in r["modeles"]}
    description = redaction.get("/api/gestion/modeles/actualites.actualite/description/").json()

    assert "dons.don" in menu_tresorerie and "actualites.actualite" not in menu_tresorerie
    assert "actualites.actualite" in menu_redaction and "dons.don" not in menu_redaction
    titre = next(c for c in description["champs"] if c["nom"] == "titre")
    assert titre["traduit"] and titre["requis"]
    assert description["droits"] == {"voir": True, "ajouter": True, "modifier": True, "supprimer": True}
    assert tresorerie.get("/api/gestion/modeles/actualites.actualite/").status_code == 403


@pytest.mark.django_db
def test_creer_modifier_rechercher_et_supprimer_une_actualite_avec_journal():
    client = client_connecte("redacteur", "Rédaction")
    base = "/api/gestion/modeles/actualites.actualite/"

    creee = client.post(base, {
        "type": "actualite", "titre_fr": "Nouvelle plantation", "slug": "nouvelle-plantation", "titre_en": "New plantation", "contenu_fr": "Texte.",
        "date_publication": "2026-11-05", "langue_origine": "fr", "publie": False,
    }, format="json")
    assert creee.status_code == 201, creee.content
    identifiant = creee.json()["id"]
    modifiee = client.patch(f"{base}{identifiant}/", {"titre_fr": "Nouvelle plantation à Mandilou"}, format="json")
    liste = client.get(base, {"recherche": "Mandilou", "f_publie": "0"}).json()

    assert modifiee.status_code == 200 and modifiee.json()["_titre"] == "Nouvelle plantation à Mandilou"
    assert liste["count"] == 1 and liste["results"][0]["id"] == identifiant
    assert client.delete(f"{base}{identifiant}/").status_code == 204
    assert not Actualite.objects.filter(pk=identifiant).exists()
    assert LogEntry.objects.filter(object_id=str(identifiant)).count() == 3


@pytest.mark.django_db
def test_regles_du_modele_appliquees_comme_dans_l_admin():
    client = client_connecte("redacteur", "Rédaction")
    artiste = client.post("/api/gestion/modeles/boutique.artiste/", {"nom": "Dindèndi", "slug": "dindendi", "genre": "traditionnel"}, format="json").json()

    oeuvre = client.post("/api/gestion/modeles/boutique.oeuvre/", {
        "artiste": artiste["id"], "titre": "Azi Pègna", "slug": "azi-pegna", "type": "album", "publie": True,
    }, format="json")

    assert oeuvre.status_code == 400
    assert "pochette" in oeuvre.json()


@pytest.mark.django_db
def test_fichiers_envoyes_en_multipart():
    client = client_connecte("redacteur", "Rédaction")

    reponse = client.post(
        "/api/gestion/modeles/boutique.produitartisanal/",
        {"_donnees": '{"nom_fr": "Pagne n° 1", "slug": "pagne-1"}', "photo": image_png()},
        format="multipart",
    )

    assert reponse.status_code == 201, reponse.content
    assert reponse.json()["photo"]["url"].endswith(".png")


@pytest.mark.django_db
def test_action_groupee_de_l_admin_reutilisee():
    client = client_connecte("redacteur", "Rédaction")
    signataire = Signataire.objects.create(organisation="Clinique", pays="Canada", categorie="cliniques", nom_contact="A", email="a@exemple.org")

    reponse = client.post("/api/gestion/modeles/charte.signataire/actions/valider/", {"ids": [signataire.pk]}, format="json")

    assert reponse.status_code == 200
    signataire.refresh_from_db()
    assert signataire.statut == Signataire.Statut.VALIDE


@pytest.mark.django_db
def test_brouillon_publication_historique_et_retour_arriere():
    client = client_connecte("redacteur", "Rédaction")
    public = APIClient()

    client.put("/api/gestion/contenus/accueil/", {"donnees": {"hero": {"fr": {"titre": "Version 1"}}}}, format="json")
    assert public.get("/api/contenus/accueil/").json() == {}
    assert client.get("/api/contenus/accueil/", {"apercu": 1}).json()["hero"]["fr"]["titre"] == "Version 1"

    client.post("/api/gestion/contenus/accueil/publier/", {}, format="json")
    client.post("/api/gestion/contenus/accueil/publier/", {"donnees": {"hero": {"fr": {"titre": "Version 2"}}}}, format="json")
    versions = client.get("/api/gestion/contenus/accueil/versions/").json()
    assert public.get("/api/contenus/accueil/").json()["hero"]["fr"]["titre"] == "Version 2"
    assert len(versions) == 1

    client.post(f"/api/gestion/contenus/accueil/versions/{versions[0]['id']}/restaurer/", {}, format="json")
    assert public.get("/api/contenus/accueil/").json()["hero"]["fr"]["titre"] == "Version 1"
    assert Revision.objects.filter(contenu__cle="accueil").count() == 2


@pytest.mark.django_db
def test_contenu_trop_volumineux_refuse():
    client = client_connecte("redacteur", "Rédaction")

    reponse = client.put("/api/gestion/contenus/accueil/", {"donnees": {"texte": "x" * 600_000}}, format="json")

    assert reponse.status_code == 400
    assert not Contenu.objects.filter(cle="accueil", brouillon__isnull=False).exists()


@pytest.mark.django_db
def test_accolades_du_texte_gardees_telles_quelles():
    # Retour de BOTF (décembre 2026) : l'adresse saisie entre accolades « ne marche pas ». Le back enregistre
    # et renvoie le texte sans y toucher ; la lecture de « {adresse} » et « {contact} » se fait dans le front.
    client = client_connecte("redacteur", "Rédaction")
    texte = "Contact : {info@blessingsoftheforest.org}, ou { contact }. Accolades seules : {} et {{x}}.\n\n**DURABILIS & CO**"
    donnees = {"sections": {"mentions": {"fr": {"texte": texte}}}}

    brouillon = client.put("/api/gestion/contenus/a-propos/", {"donnees": donnees}, format="json")
    client.post("/api/gestion/contenus/a-propos/publier/", {}, format="json")

    assert brouillon.status_code == 200
    assert APIClient().get("/api/contenus/a-propos/").json() == donnees


@pytest.mark.django_db
def test_mediatheque_refuse_le_svg_et_efface_les_fichiers():
    client = client_connecte("redacteur", "Rédaction")
    svg = SimpleUploadedFile("logo.svg", b"<svg onload='alert(1)'/>", content_type="image/svg+xml")

    refuse = client.post("/api/gestion/medias/", {"fichier": svg}, format="multipart")
    accepte = client.post("/api/gestion/medias/", {"fichier": image_png(), "texte_alternatif": "Plants d'iboga"}, format="multipart")

    assert refuse.status_code == 400
    assert accepte.status_code == 201 and accepte.json()["type"] == "image" and accepte.json()["largeur"] == 40
    media = Media.objects.get()
    chemin = media.fichier.path
    assert client.delete(f"/api/gestion/medias/{media.pk}/").status_code == 204
    import os

    assert not os.path.exists(chemin)


@pytest.mark.django_db
def test_comptes_geres_par_les_administrateurs_seulement():
    redaction = client_connecte("redacteur", "Rédaction")
    administrateur = client_connecte("admin-botf", administrateur=True)

    assert redaction.get("/api/gestion/utilisateurs/").status_code == 403
    cree = administrateur.post("/api/gestion/utilisateurs/", {
        "username": "nouvelle", "first_name": "Nouvelle", "email": "n@exemple.org", "groupes": ["Rédaction"], "mot_de_passe": "provisoire-tres-solide-2026",
    }, format="json")
    assert cree.status_code == 201, cree.content
    activation = administrateur.post(f"/api/gestion/utilisateurs/{cree.json()['id']}/double-auth/", {}, format="json").json()
    assert activation["qr_svg"].startswith("<") and len(activation["codes_secours"]) == 10
    soi = get_user_model().objects.get(username="admin-botf")
    assert administrateur.patch(f"/api/gestion/utilisateurs/{soi.pk}/", {"is_superuser": False}, format="json").status_code == 400


@pytest.mark.django_db
def test_chaque_modele_gere_se_decrit_et_se_liste():
    from site_web.gestion.registre import CLES

    client = client_connecte("admin-botf", administrateur=True)
    for cle in CLES:
        description = client.get(f"/api/gestion/modeles/{cle}/description/")
        liste = client.get(f"/api/gestion/modeles/{cle}/", {"tri": "-id"})
        assert description.status_code == 200, (cle, description.content[:300])
        assert liste.status_code == 200, (cle, liste.content[:300])
        assert description.json()["sections"], cle
