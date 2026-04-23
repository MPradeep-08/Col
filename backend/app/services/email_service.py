import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings
from app.utils import logger

class EmailService:
    @staticmethod
    def send_email(subject: str, recipient: str, body: str):
        if not settings.SMTP_USER or not settings.SMTP_PASS:
            logger.warning(f"Email skipped (no credentials): To: {recipient}, Subject: {subject}")
            return False

        try:
            msg = MIMEMultipart()
            msg['From'] = settings.SMTP_FROM
            msg['To'] = recipient
            msg['Subject'] = subject
            msg.attach(MIMEText(body, 'html'))

            server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT)
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASS)
            server.send_message(msg)
            server.quit()
            logger.info(f"Email sent successfully to {recipient}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email to {recipient}: {e}")
            return False

# Standalone function for convenience
def send_email(subject: str, recipient: str, body: str) -> bool:
    """Send an email using the EmailService."""
    return EmailService.send_email(subject, recipient, body)
