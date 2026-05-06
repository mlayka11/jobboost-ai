import logging
import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

_RESEND_URL = "https://api.resend.com/emails"
_FROM = "JobBoost AI <onboarding@resend.dev>"


def _send(to_email: str, subject: str, html: str, text: str) -> bool:
    if not settings.RESEND_API_KEY:
        logger.info("RESEND_API_KEY not configured — email to %s skipped. Subject: %s", to_email, subject)
        return False
    try:
        r = httpx.post(
            _RESEND_URL,
            headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
            json={"from": _FROM, "to": [to_email], "subject": subject, "html": html, "text": text},
            timeout=10,
        )
        r.raise_for_status()
        logger.info("Email sent to %s: %s", to_email, subject)
        return True
    except Exception as exc:
        logger.error("Failed to send email to %s: %s", to_email, exc)
        return False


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


def send_verification_email(to_email: str, verify_url: str) -> bool:
    return _send(
        to_email,
        subject="Verify your JobBoost AI email",
        html=_VERIFY_HTML.format(verify_url=verify_url),
        text=f"Verify your JobBoost AI account:\n\n{verify_url}\n\nThis link expires in 24 hours.",
    )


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
    </p>
  </div>
</body>
</html>
"""


def send_password_reset_email(to_email: str, reset_url: str) -> bool:
    return _send(
        to_email,
        subject="Reset your JobBoost AI password",
        html=_RESET_HTML.format(reset_url=reset_url),
        text=f"Reset your JobBoost AI password:\n\n{reset_url}\n\nThis link expires in 1 hour.",
    )
