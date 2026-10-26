from django_otp import devices_for_user
from django_otp.admin import OTPAdminAuthenticationForm, OTPAdminSite
from django_otp.plugins.otp_static.models import StaticDevice
from django_otp.plugins.otp_totp.models import TOTPDevice


class FormulaireConnexion(OTPAdminAuthenticationForm):
    """
    Identifiant, mot de passe et code sur un seul écran. Le code saisi désigne lui-même l'appareil :
    6 chiffres pour l'application du téléphone, sinon un code de secours (8 caractères, usage unique).
    """

    def _chosen_device(self, user):
        appareil = super()._chosen_device(user)
        if appareil is None:
            code = (self.cleaned_data.get("otp_token") or "").strip()
            modele = TOTPDevice if code.isdigit() and len(code) == 6 else StaticDevice
            appareils = [a for a in devices_for_user(user, confirmed=True, for_verify=True) if isinstance(a, modele)]
            if len(appareils) == 1:
                appareil = appareils[0]
        return appareil


class AdminDoubleAuth(OTPAdminSite):
    login_form = FormulaireConnexion
