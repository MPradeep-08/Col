import pyotp
import qrcode
from io import BytesIO
import base64

class MfaService:
    @staticmethod
    def generate_secret():
        return pyotp.random_base32()

    @staticmethod
    def get_provisioning_uri(email: str, secret: str):
        return pyotp.totp.TOTP(secret).provisioning_uri(name=email, issuer_name="AI-HR-System")

    @staticmethod
    def generate_qr_code(provisioning_uri: str):
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(provisioning_uri)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")
        
        buffered = BytesIO()
        img.save(buffered, format="PNG")
        return base64.b64encode(buffered.getvalue()).decode()

    @staticmethod
    def verify_token(secret: str, token: str):
        totp = pyotp.totp.TOTP(secret)
        return totp.verify(token)
