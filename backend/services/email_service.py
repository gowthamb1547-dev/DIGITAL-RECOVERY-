import os
import smtplib
from email.mime.text import MIMEText
from email.utils import formataddr


def send_owner_notification(item, message_doc):
    """
    Send email to owner when a new public message is created.
    Controlled by EMAIL_ENABLED flag.
    """
    enabled = os.getenv("EMAIL_ENABLED", "false").lower() == "true"
    if not enabled:
        return False

    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")
    email_from = os.getenv("EMAIL_FROM", "SDORP <notify@example.com>")
    owner_email = _owner_email_for_item(item)
    if not owner_email:
        return False

    subject = f"[SDORP] New message for {item.get('name')}"
    body = f"A new message was left for your item {item.get('name')}:\n\n{message_doc.get('message')}\n\nContact: {message_doc.get('contact','N/A')}"

    msg = MIMEText(body)
    msg["Subject"] = subject
    msg["From"] = email_from
    msg["To"] = owner_email

    with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.sendmail(email_from, [owner_email], msg.as_string())
    return True


def _owner_email_for_item(item):
    # owner email is not embedded on item; caller should embed if needed.
    # For now we expect caller to set item["owner_email"] optionally.
    return item.get("owner_email")

