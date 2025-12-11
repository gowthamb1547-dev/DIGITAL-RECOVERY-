from io import BytesIO
import os
import logging
import qrcode

logger = logging.getLogger(__name__)


def _resolve_base_url():
    env_url = os.getenv("FRONTEND_URL") or os.getenv("FRONTEND_BASE_URL")
    if env_url:
        return env_url.rstrip("/")
    return None


def build_public_scan_url(token: str, request=None) -> str:
    base = _resolve_base_url()
    if base:
        return f"{base}/scan/{token}"
    if request:
        scheme = request.scheme
        host = request.host
        return f"{scheme}://{host}/scan/{token}"
    return f"/scan/{token}"


def generate_qr_png(token, request=None):
    """
    Create a PNG QR code that points to the public scan route.
    Returns BytesIO ready for send_file.
    """
    scan_url = build_public_scan_url(token, request)
    logger.info(f"QR URL generated: {scan_url}")
    qr = qrcode.QRCode(version=1, box_size=10, border=3)
    qr.add_data(scan_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = BytesIO()
    img.save(buffer, format="PNG")
    buffer.seek(0)
    return buffer


def ensure_qr_url(item: dict, db=None, request=None) -> str:
    """
    Ensure the item carries a non-localhost QR URL. If missing or localhost, regenerate and persist.
    """
    url = item.get("qr_url")
    if url and not _is_localhost(url):
        return url
    new_url = build_public_scan_url(item.get("qr_token"), request)
    item["qr_url"] = new_url
    if db is not None and item.get("_id"):
        db.items.update_one({"_id": item["_id"]}, {"$set": {"qr_url": new_url}})
    logger.info(f"QR URL updated: {new_url}")
    return new_url


def _is_localhost(url: str) -> bool:
    if not url:
        return True
    return "localhost" in url or "127.0.0.1" in url

