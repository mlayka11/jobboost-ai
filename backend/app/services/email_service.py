import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.core.config import settings

logger = logging.getLogger(__name__)

_RESET_HTML = """\
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;background:#0d0b1a;color:#e2e0ff;padding:40px 0;margin:0">
  <div style="max-width:480px;margin:0 auto;background:#131026;border:1px solid #1f1c35;border-radius:16px;padding:40px">
    <h1 style="color:#a78bfa;font-size:22px;margin:0 0 8px">Reset your password</h1>
    <p style="color:#9ca3af;font-size:14px;margin:0 0 32px">
      We received a request to reset your JobBoost AI password.
      This link expires in <strong style="color:#e2e0ff">1 hour</strong>.
    </p>
    <a href="{reset_url}"
       style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;
              border-radius:10px;padding:12px 28px;font-size:15px;font-weight:600">
      Reset Password
    </a>
    <p style="color:#6b7280;font-size:12px;margin:32px 0 0">
      If you didn't request this, you can safely ignore this email.
      Your password won't change.
    </p>
  </div>
</body>
</html>
"""

_RESET_TEXT = """\
Reset your JobBoost AI password
================================
Click the link below to reset your password. This link expires in 1 hour.

{reset_url}

If you didn't request this, ignore this email — your password won't change.
"""


_VERIFY_HTML = """\
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;background:#0d0b1a;color:#e2e0ff;padding:40px 0;margin:0">
  <div style="max-width:480px;margin:0 auto;background:#131026;border:1px solid #1f1c35;border-radius:16px;padding:40px">
    <h1 style="color:#a78bfa;font-size:22px;margin:0 0 8px">Verify your email</h1>
    <p style="color:#9ca3af;font-size:14px;margin:0 0 32px">
      Welcome to JobBoost AI! Click the button below to activate your account.
      This link expires in <strong style="color:#e2e0ff">24 hours</strong>.
    </p>
    <a href="{verify_url}"
       style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;
              border-radius:10px;padding:12px 28px;font-size:15px;font-weight:600">
      Verify my email
    </a>
    <p style="color:#6b7280;font-size:12px;margin:32px 0 0">
      If you didn't create an account, you can safely ignore this email.
    </p>
  </div>
</body>
</html>
"""

_VERIFY_TEXT = """\
Verify your JobBoost AI email
==============================
Click the link below to activate your account. This link expires in 24 hours.

{verify_url}

If you didn't create an account, ignore this email.
"""


def send_verification_email(to_email: str, verify_url: str) -> bool:
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        logger.info("SMTP not configured — verify link for %s: %s", to_email, verify_url)
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Verify your JobBoost AI email"
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to_email
    msg.attach(MIMEText(_VERIFY_TEXT.format(verify_url=verify_url), "plain"))
    msg.attach(MIMEText(_VERIFY_HTML.format(verify_url=verify_url), "html"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            if settings.SMTP_TLS:
                smtp.starttls()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.sendmail(settings.SMTP_FROM, to_email, msg.as_string())
        logger.info("Verification email sent to %s", to_email)
        return True
    except Exception as exc:
        logger.error("Failed to send verification email to %s: %s", to_email, exc)
        return False


def send_password_reset_email(to_email: str, reset_url: str) -> bool:
    """Send a password reset email via SMTP. Returns True on success.

    Falls back to logging only if SMTP_HOST / SMTP_USER are not configured.
    """
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        logger.info("SMTP not configured — reset link for %s: %s", to_email, reset_url)
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Reset your JobBoost AI password"
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to_email
    msg.attach(MIMEText(_RESET_TEXT.format(reset_url=reset_url), "plain"))
    msg.attach(MIMEText(_RESET_HTML.format(reset_url=reset_url), "html"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            if settings.SMTP_TLS:
                smtp.starttls()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.sendmail(settings.SMTP_FROM, to_email, msg.as_string())
        logger.info("Password reset email sent to %s", to_email)
        return True
    except Exception as exc:
        logger.error("Failed to send reset email to %s: %s", to_email, exc)
        return False
