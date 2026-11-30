"""
Groupes de l'admin : chacun ne voit que ce dont il a besoin (données personnelles des donateurs
et acheteurs réservées à la trésorerie). Recréés à chaque migration, sans toucher aux membres.
"""

from django.contrib.auth.models import Group, Permission

TOUT = ("add", "change", "delete", "view")
GROUPES = {
    "Rédaction": {
        "actualites.actualite": TOUT,
        "projets.association": TOUT,
        "projets.photoassociation": TOUT,
        "chiffres.chiffrecle": TOUT,
        "plaidoyer.jalon": TOUT,
        "plaidoyer.recommandation": TOUT,
        "plaidoyer.acteur": TOUT,
        "ressources.document": TOUT,
        "temoignages.temoignage": TOUT,
        "boutique.artiste": TOUT,
        "boutique.oeuvre": TOUT,
        "boutique.piste": TOUT,
        "boutique.produitartisanal": TOUT,
        "temoignages.declaration": TOUT,
        "core.province": TOUT,
        "core.rite": TOUT,
        "core.domaine": TOUT,
        "core.theme": TOUT,
        # Médiathèque, apparence et contenus des pages (interface de gestion).
        "site_web.media": TOUT,
        "site_web.contenu": TOUT,
        # Valider les signatures de la charte.
        "charte.signataire": ("change", "view"),
        # Suivre les demandes de partenariat ; exporter et effacer les abonnés de la newsletter.
        "contacts.demandepartenariat": ("change", "delete", "view"),
        # Suivre les demandes de mise en relation de l'annuaire (reçue, transmise, refusée).
        "plaidoyer.demandemiseenrelation": ("change", "delete", "view"),
        # Espace membre : valider les comptes, relire les contributions, examiner les candidatures des centres.
        "membres.membre": ("change", "delete", "view"),
        "forum.rubrique": TOUT,
        "forum.contribution": ("change", "delete", "view"),
        "centres.candidature": ("change", "view"),
        "centres.piecejustificative": ("view",),
        "contacts.inscriptionnewsletter": ("delete", "view"),
    },
    "Trésorerie": {
        "dons.don": ("view",),
        "dons.versement": ("view",),
        "dons.montantsuggere": TOUT,
        # « change » pour renvoyer un lien de téléchargement à un acheteur.
        "boutique.achat": ("change", "view"),
        "boutique.oeuvre": ("view",),
        "boutique.artiste": ("view",),
    },
}


def creer_groupes(**kwargs):
    for nom, droits in GROUPES.items():
        groupe, _ = Group.objects.get_or_create(name=nom)
        codes = []
        for modele, actions in droits.items():
            app, nom_modele = modele.split(".")
            codes += [(app, f"{action}_{nom_modele}") for action in actions]
        permissions = [p for p in Permission.objects.select_related("content_type") if (p.content_type.app_label, p.codename) in codes]
        groupe.permissions.set(permissions)
