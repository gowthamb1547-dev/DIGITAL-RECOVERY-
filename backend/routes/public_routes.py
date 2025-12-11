import datetime
from bson import ObjectId
from flask import Blueprint, request, jsonify

from backend.db import get_db
from backend.services.email_service import send_owner_notification
from backend.utils.qr_utils import ensure_qr_url


bp = Blueprint("public", __name__, url_prefix="/api/public")


def _db_ready(db):
    return hasattr(db, "items") and getattr(db, "available", True)


@bp.route("/items/<qr_token>", methods=["GET"])
def public_item(qr_token):
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        item = db.items.find_one({"qr_token": qr_token})
        if not item:
            return jsonify({"error": "Item not found"}), 404

        ensure_qr_url(item, db, request)
        message_count = db.messages.count_documents({"item_id": item["_id"]})
        return jsonify(
            {
                "name": item["name"],
                "status": item["status"],
                "description": item.get("description", ""),
                "message_count": message_count,
                "qr_url": item.get("qr_url"),
            }
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/items/<qr_token>/message", methods=["POST"])
def leave_message(qr_token):
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        item = db.items.find_one({"qr_token": qr_token})
        if not item:
            return jsonify({"error": "Item not found"}), 404

        data = request.get_json() or {}
        message = data.get("message", "").strip()
        contact = data.get("contact", "").strip()
        if not message:
            return jsonify({"error": "Message is required"}), 400

        doc = {
            "item_id": item["_id"],
            "owner_id": item["owner_id"],
            "message": message,
            "contact": contact,
            "created_at": datetime.datetime.utcnow(),
        }
        db.messages.insert_one(doc)
        owner = db.users.find_one({"_id": item["owner_id"]})
        if owner:
            item["owner_email"] = owner.get("email")
        send_owner_notification(item, doc)
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/items/qr/<qr_token>/public", methods=["GET"])
def public_item_new(qr_token):
    # Backward compatible endpoint for QR scan flow
    return public_item(qr_token)

