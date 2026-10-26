"""
Import des fichiers audio de la boutique : fichier vendu, liste des morceaux et extrait à écouter.

Le dossier contient une entrée par œuvre, nommée d'après son identifiant (slug) : un dossier ou un
ZIP de MP3 pour un album, un MP3 pour un titre. Les morceaux sont classés par le numéro en tête du
nom de fichier (« 01 Mazimba.mp3 »).

    python manage.py importer_musique ~/musique             # œuvres sans fichier vendu
    python manage.py importer_musique ~/musique --maj       # remplace aussi les fichiers déjà déposés
    python manage.py importer_musique ~/musique --nouvel-extrait

Pour chaque œuvre : les infos des MP3 sont réécrites (titre, nom de scène de l'artiste, album,
numéro, pochette) et rien d'autre n'est gardé, ni nom civil ni commentaire ; l'album est vendu en
ZIP « 01 - Titre.mp3 » ; l'extrait (30 s du premier morceau) n'est créé que s'il manque.
"""

import io
import re
import shutil
import subprocess
import tempfile
import zipfile
from datetime import timedelta
from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from mutagen.id3 import APIC, ID3, TALB, TDRC, TIT2, TPE1, TPE2, TRCK
from mutagen.id3 import delete as effacer_infos
from mutagen.mp3 import MP3
from PIL import Image

from boutique.models import Oeuvre, Piste

DUREE_EXTRAIT = 30
TAILLE_POCHETTE = 600
NUMERO = re.compile(r"^\s*(\d+)[\s._-]*(.*)$")
INTERDIT = re.compile(r'[\\/:*?"<>|]+')


def ffmpeg():
    """ffmpeg du système, sinon celui fourni par imageio-ffmpeg (aucune installation administrateur)."""
    chemin = shutil.which("ffmpeg")
    if chemin:
        return chemin
    try:
        import imageio_ffmpeg
    except ImportError:
        raise CommandError("ffmpeg introuvable : l'installer, ou pip install imageio-ffmpeg.") from None
    return imageio_ffmpeg.get_ffmpeg_exe()


def reparer(texte):
    """« DindÃ¨ndi » → « Dindèndi » : texte UTF-8 relu en Latin-1 par le logiciel qui a rempli les infos."""
    try:
        return texte.encode("latin-1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return texte


def nom_de_fichier(texte):
    return INTERDIT.sub("-", texte).strip(" .")


def morceaux(source, travail):
    """(nom d'origine sans extension, chemin) de chaque MP3 de la source : dossier, ZIP ou MP3 seul."""
    if source.is_file() and source.suffix.lower() == ".zip":
        (travail / "source").mkdir()
        with zipfile.ZipFile(source) as archive:
            mp3 = [m for m in archive.infolist() if not m.is_dir() and m.filename.lower().endswith(".mp3")]
            for rang, membre in enumerate(mp3):
                # Extraits à plat sous un nom neutre : aucun chemin de l'archive n'est suivi.
                cible = travail / "source" / f"{rang}.mp3"
                with archive.open(membre) as entree, open(cible, "wb") as sortie:
                    shutil.copyfileobj(entree, sortie)
                yield Path(membre.filename).stem, cible
    elif source.is_file():
        yield source.stem, source
    else:
        for chemin in sorted(source.rglob("*")):
            if chemin.is_file() and chemin.suffix.lower() == ".mp3":
                yield chemin.stem, chemin


def classer(fichiers, unique):
    """Liste (numéro, titre, chemin) dans l'ordre de l'album. Le titre vient des infos du MP3, sinon du nom de fichier."""
    pistes = {}
    for nom, chemin in fichiers:
        numero, reste = (1, nom) if unique else (None, nom)
        if not unique:
            trouve = NUMERO.match(nom)
            if not trouve:
                raise CommandError(f"« {nom} » : numéro de morceau absent en tête du nom de fichier.")
            numero, reste = int(trouve[1]), trouve[2]
        if numero in pistes:
            raise CommandError(f"Deux morceaux portent le numéro {numero}.")
        infos = MP3(chemin).tags
        titre = reparer(str(infos["TIT2"])) if infos and "TIT2" in infos else ""
        # Espaces doubles ou insécables laissées par le studio.
        pistes[numero] = (" ".join(titre.split()) or reste.replace("_", "'").strip(), chemin)
    numeros = sorted(pistes)
    if numeros != list(range(1, len(numeros) + 1)):
        raise CommandError(f"Numérotation des morceaux incomplète : {numeros}.")
    return [(n, *pistes[n]) for n in numeros]


class Command(BaseCommand):
    help = "Dépose les fichiers vendus de la boutique (ZIP d'album ou MP3), la liste des morceaux et l'extrait de 30 s."

    def add_arguments(self, parser):
        parser.add_argument("dossier", type=Path)
        parser.add_argument("--maj", action="store_true", help="Remplace le fichier vendu et les morceaux déjà déposés.")
        parser.add_argument("--nouvel-extrait", action="store_true", help="Recoupe l'extrait même s'il existe.")
        parser.add_argument("--debut-extrait", type=int, default=0, help="Début de l'extrait dans le premier morceau, en secondes.")

    def handle(self, dossier, maj=False, nouvel_extrait=False, debut_extrait=0, **options):
        if not dossier.is_dir():
            raise CommandError(f"Dossier introuvable : {dossier}")
        self.ffmpeg = ffmpeg()
        oeuvres = {o.slug: o for o in Oeuvre.objects.select_related("artiste")}
        for source in sorted(dossier.iterdir()):
            slug = source.stem if source.is_file() else source.name
            oeuvre = oeuvres.get(slug)
            if oeuvre is None:
                self.stdout.write(self.style.WARNING(f"{source.name} : aucune œuvre « {slug} », ignoré."))
                continue
            if oeuvre.fichier and not maj:
                self.stdout.write(f"{oeuvre} : fichier déjà déposé (--maj pour le remplacer).")
                continue
            with tempfile.TemporaryDirectory() as travail:
                self.importer(oeuvre, source, Path(travail), nouvel_extrait, debut_extrait)

    @transaction.atomic
    def importer(self, oeuvre, source, travail, nouvel_extrait, debut_extrait):
        album = oeuvre.type == Oeuvre.Type.ALBUM
        pistes = classer(morceaux(source, travail), unique=not album)
        if not album and len(pistes) != 1:
            raise CommandError(f"{oeuvre} est un titre : un seul MP3 attendu, {len(pistes)} trouvés.")
        pochette = self.lire_pochette(oeuvre)

        propres = []
        for numero, titre, chemin in pistes:
            cible = travail / "propre" / f"{numero:02d} - {nom_de_fichier(titre)}.mp3"
            cible.parent.mkdir(exist_ok=True)
            shutil.copyfile(chemin, cible)
            self.ecrire_infos(cible, oeuvre, numero, len(pistes), titre, pochette)
            propres.append((numero, titre, cible, MP3(cible).info.length))

        if album:
            vendu = travail / f"{oeuvre.slug}.zip"
            dossier_zip = nom_de_fichier(f"{oeuvre.artiste.nom} - {oeuvre.titre}")
            # Pas de compression : un MP3 ne se compresse pas, autant épargner le serveur.
            with zipfile.ZipFile(vendu, "w", zipfile.ZIP_STORED) as archive:
                for _, _, chemin, _ in propres:
                    archive.write(chemin, f"{dossier_zip}/{chemin.name}")
        else:
            vendu = travail / f"{oeuvre.slug}.mp3"
            shutil.move(propres[0][2], vendu)
            propres[0] = (*propres[0][:2], vendu, propres[0][3])

        if oeuvre.fichier:
            oeuvre.fichier.delete(save=False)
        with open(vendu, "rb") as contenu:
            oeuvre.fichier.save(vendu.name, File(contenu), save=False)

        oeuvre.pistes.all().delete()
        Piste.objects.bulk_create(
            Piste(oeuvre=oeuvre, numero=n, titre=t, duree=timedelta(seconds=round(d))) for n, t, _, d in propres
        )

        if nouvel_extrait or not oeuvre.extrait:
            extrait = travail / f"{oeuvre.slug}-extrait.mp3"
            self.couper(propres[0][2], extrait, debut_extrait)
            if oeuvre.extrait:
                oeuvre.extrait.delete(save=False)
            with open(extrait, "rb") as contenu:
                oeuvre.extrait.save(extrait.name, File(contenu), save=False)
        oeuvre.save()

        total = timedelta(seconds=round(sum(d for *_, d in propres)))
        self.stdout.write(self.style.SUCCESS(f"{oeuvre} : {len(propres)} morceau(x), {total}, fichier « {oeuvre.fichier.name} »."))

    def lire_pochette(self, oeuvre):
        """Pochette réduite en JPEG de 600 px : elle est copiée dans chaque morceau, l'originale alourdirait tout l'album."""
        if not oeuvre.pochette:
            return None
        with oeuvre.pochette.open("rb") as fichier:
            image = Image.open(fichier).convert("RGB")
            image.thumbnail((TAILLE_POCHETTE, TAILLE_POCHETTE))
        sortie = io.BytesIO()
        image.save(sortie, "JPEG", quality=85)
        return sortie.getvalue()

    def ecrire_infos(self, chemin, oeuvre, numero, total, titre, pochette):
        effacer_infos(chemin)
        infos = ID3()
        infos.add(TIT2(encoding=3, text=titre))
        infos.add(TPE1(encoding=3, text=oeuvre.artiste.nom))
        infos.add(TPE2(encoding=3, text=oeuvre.artiste.nom))
        infos.add(TALB(encoding=3, text=oeuvre.titre))
        infos.add(TRCK(encoding=3, text=f"{numero}/{total}"))
        if oeuvre.annee:
            infos.add(TDRC(encoding=3, text=str(oeuvre.annee)))
        if pochette:
            infos.add(APIC(encoding=3, mime="image/jpeg", type=3, desc="Pochette", data=pochette))
        infos.save(chemin, v2_version=3)

    def couper(self, source, cible, debut):
        fondu = DUREE_EXTRAIT - 2
        commande = [
            self.ffmpeg, "-v", "error", "-y", "-ss", str(debut), "-t", str(DUREE_EXTRAIT), "-i", str(source),
            "-map", "0:a", "-map_metadata", "-1", "-af", f"afade=t=in:d=1,afade=t=out:st={fondu}:d=2",
            "-c:a", "libmp3lame", "-b:a", "128k", str(cible),
        ]
        resultat = subprocess.run(commande, capture_output=True, text=True)
        if resultat.returncode:
            raise CommandError(f"Découpe de l'extrait impossible : {resultat.stderr.strip()}")
