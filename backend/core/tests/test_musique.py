import io
import subprocess
import zipfile
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

import pytest
from django.core.files.base import ContentFile
from django.core.files.storage import storages
from django.core.management import call_command
from django.core.management.base import CommandError
from mutagen.mp3 import MP3
from PIL import Image

from boutique.models import Artiste, Oeuvre
from core.management.commands.importer_musique import ffmpeg, reparer


@pytest.fixture(autouse=True)
def stockage(db, settings, tmp_path, monkeypatch):
    settings.MEDIA_ROOT = tmp_path / "media"
    settings.STORAGES = {
        **settings.STORAGES,
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage", "OPTIONS": {"location": tmp_path / "media"}},
        "prive": {"BACKEND": "django.core.files.storage.FileSystemStorage", "OPTIONS": {"location": tmp_path / "prive", "base_url": None}},
    }
    monkeypatch.setattr(Oeuvre._meta.get_field("fichier"), "storage", storages["prive"])
    for champ in ("pochette", "extrait"):
        monkeypatch.setattr(Oeuvre._meta.get_field(champ), "storage", storages["default"])


def mp3(chemin, secondes, titre=None, artiste=None):
    """Petit MP3 de silence, avec des infos comme celles livrées par le studio."""
    commande = [ffmpeg(), "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", str(secondes)]
    if titre:
        commande += ["-metadata", f"title={titre}", "-metadata", f"artist={artiste}", "-metadata", "comment=studio"]
    subprocess.run([*commande, "-c:a", "libmp3lame", "-b:a", "64k", str(chemin)], check=True)
    return chemin


@pytest.fixture
def dindendi():
    return Artiste.objects.create(nom="Dindèndi", slug="dindendi")


@pytest.fixture
def album(dindendi):
    oeuvre = Oeuvre.objects.create(artiste=dindendi, titre="Azi Pègna", slug="azi-pegna", prix=Decimal("20"), annee=2024)
    image = io.BytesIO()
    Image.new("RGB", (1500, 1500), "green").save(image, "PNG")
    oeuvre.pochette.save("azi.png", ContentFile(image.getvalue()))
    return oeuvre


@pytest.fixture
def livraison(tmp_path):
    """ZIP tel qu'exporté du Drive : sous-dossier, morceaux dans le désordre, image en plus, accents cassés."""
    sources = tmp_path / "sources"
    sources.mkdir()
    a = mp3(sources / "a.mp3", 40, "Mazimba (intro)", "Nom Civil")
    b = mp3(sources / "b.mp3", 5, "MotovÃ©", "Nom Civil")
    dossier = tmp_path / "musique"
    dossier.mkdir()
    with zipfile.ZipFile(dossier / "azi-pegna.zip", "w") as archive:
        archive.write(b, "Fichiers MP3/02 Motové.mp3")
        archive.write(a, "Fichiers MP3/01 Mazimba (intro).mp3")
        archive.writestr("Fichiers MP3/pochette.jpg", b"image")
    return dossier


def test_reparer_les_accents_casses():
    assert reparer("DindÃ¨ndi") == "Dindèndi"
    assert reparer("Dindèndi") == "Dindèndi"
    assert reparer("MASSIMBA") == "MASSIMBA"


def test_album_importe_zip_propre_morceaux_et_extrait(album, livraison, tmp_path):
    call_command("importer_musique", livraison, stdout=None)

    album.refresh_from_db()
    assert album.fichier.name.startswith("boutique/oeuvres/azi-pegna")
    assert (tmp_path / "prive" / album.fichier.name).exists()
    with zipfile.ZipFile(album.fichier.path) as archive:
        assert archive.namelist() == ["Dindèndi - Azi Pègna/01 - Mazimba (intro).mp3", "Dindèndi - Azi Pègna/02 - Motové.mp3"]
        archive.extract(archive.namelist()[1], tmp_path / "verif")
    infos = MP3(tmp_path / "verif" / "Dindèndi - Azi Pègna" / "02 - Motové.mp3").tags
    # Nom de scène seulement : le nom civil et les commentaires du studio disparaissent.
    assert str(infos["TPE1"]) == "Dindèndi"
    assert str(infos["TIT2"]) == "Motové"
    assert str(infos["TALB"]) == "Azi Pègna"
    assert str(infos["TRCK"]) == "2/2"
    assert str(infos["TDRC"]) == "2024"
    # Pochette réduite : elle est copiée dans chaque morceau.
    pochette = infos.getall("APIC")[0]
    assert pochette.mime == "image/jpeg"
    assert Image.open(io.BytesIO(pochette.data)).size == (600, 600)
    assert not infos.getall("COMM")

    assert [(p.numero, p.titre) for p in album.pistes.all()] == [(1, "Mazimba (intro)"), (2, "Motové")]
    assert album.pistes.get(numero=2).duree == timedelta(seconds=5)

    extrait = MP3(album.extrait.path)
    assert 29 <= extrait.info.length <= 31
    # Extrait sans infos de l'original (nom civil, etc.).
    assert "TPE1" not in extrait.tags and "TIT2" not in extrait.tags


def test_titre_seul_vendu_en_mp3(dindendi, tmp_path):
    titre = Oeuvre.objects.create(artiste=dindendi, titre="Ibogaïne Roots", slug="ibogaine-roots", type=Oeuvre.Type.TITRE)
    dossier = tmp_path / "musique"
    dossier.mkdir()
    mp3(dossier / "ibogaine-roots.mp3", 3, "Ibogaïne Roots  (Remastered)", "missambo")

    call_command("importer_musique", dossier, stdout=None)

    titre.refresh_from_db()
    assert titre.fichier.name.endswith(".mp3")
    assert str(MP3(titre.fichier.path).tags["TPE1"]) == "Dindèndi"
    assert list(titre.pistes.values_list("titre", flat=True)) == ["Ibogaïne Roots (Remastered)"]
    assert titre.extrait


def test_extrait_existant_garde_et_fichier_remplace_seulement_avec_maj(album, livraison):
    album.extrait.save("choisi-par-l-artiste.mp3", ContentFile(b"EXTRAIT"))
    album.fichier.save("ancien.zip", ContentFile(b"ANCIEN"))

    call_command("importer_musique", livraison, stdout=None)
    album.refresh_from_db()
    assert Path(album.fichier.path).read_bytes() == b"ANCIEN"

    call_command("importer_musique", livraison, "--maj", stdout=None)
    album.refresh_from_db()
    assert zipfile.is_zipfile(album.fichier.path)
    assert Path(album.extrait.path).read_bytes() == b"EXTRAIT"
    assert album.pistes.count() == 2

    call_command("importer_musique", livraison, "--maj", "--nouvel-extrait", stdout=None)
    album.refresh_from_db()
    assert MP3(album.extrait.path).info.length > 20


def test_numerotation_incomplete_refusee(album, tmp_path):
    dossier = tmp_path / "musique" / "azi-pegna"
    dossier.mkdir(parents=True)
    mp3(dossier / "01 Mazimba.mp3", 1)
    mp3(dossier / "03 Momba.mp3", 1)

    with pytest.raises(CommandError, match="incomplète"):
        call_command("importer_musique", dossier.parent, stdout=None)
    album.refresh_from_db()
    assert not album.fichier
    assert not album.pistes.exists()
