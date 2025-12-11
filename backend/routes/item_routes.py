import datetime
from bson import ObjectId
from flask import Blueprint, request, jsonify, send_file
from io import BytesIO

from backend.auth import auth_required
from backend.db import get_db
from backend.utils.qr_utils import generate_qr_png, ensure_qr_url


bp = Blueprint("items", __name__, url_prefix="/api/items")

ALLOWED_TRANSITIONS = {
    "REGISTERED": ["ACTIVE"],
    "ACTIVE": ["REPORTED_LOST", "CLOSED"],
    "REPORTED_LOST": ["FOUND", "CLOSED"],
    "FOUND": ["VERIFIED", "CLOSED"],
    "VERIFIED": ["ACTIVE", "CLOSED"],
    "CLOSED": [],
}


def add_history(item, action, note=""):
    entry = {"action": action, "note": note, "timestamp": datetime.datetime.utcnow()}
    item.setdefault("history", []).append(entry)
    return entry


def _oid(value):
    try:
        return ObjectId(value)
    except Exception:
        return None


def _db_ready(db):
    return hasattr(db, "items")


@bp.route("", methods=["POST"])
@auth_required
def create_item():
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        data = request.get_json() or {}
        name = data.get("name", "").strip()
        description = data.get("description", "").strip()
        if not name:
            return jsonify({"error": "Name is required"}), 400

        item = {
            "owner_id": request.user_id,
            "name": name,
            "description": description,
            "status": "REGISTERED",
            "qr_token": str(ObjectId()),
            "qr_url": None,
            "created_at": datetime.datetime.utcnow(),
            "updated_at": datetime.datetime.utcnow(),
            "history": [],
        }
        item["qr_url"] = ensure_qr_url(item, db, request)
        add_history(item, "REGISTERED")
        result = db.items.insert_one(item)
        item["_id"] = result.inserted_id
        return jsonify(serialize_item(item, request, db)), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("", methods=["GET"])
@auth_required
def list_items():
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        cursor = db.items.find({"owner_id": request.user_id}).sort("created_at", -1)
        items = []
        for doc in cursor:
            ensure_qr_url(doc, db, request)
            items.append(serialize_item(doc, request, db))
        return jsonify(items)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/<item_id>", methods=["GET"])
@auth_required
def get_item(item_id):
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        oid = _oid(item_id)
        if not oid:
            return jsonify({"error": "Invalid item id"}), 400
        item = db.items.find_one({"_id": oid, "owner_id": request.user_id})
        if not item:
            return jsonify({"error": "Item not found"}), 404
        ensure_qr_url(item, db, request)
        messages = list(
            db.messages.find({"item_id": item["_id"]}).sort("created_at", -1)
        )
        return jsonify({"item": serialize_item(item, request, db), "messages": [serialize_message(m) for m in messages]})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/<item_id>/status", methods=["PUT"])
@auth_required
def update_status(item_id):
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        data = request.get_json() or {}
        new_status = data.get("status", "").upper()
        oid = _oid(item_id)
        if not oid:
            return jsonify({"error": "Invalid item id"}), 400
        item = db.items.find_one({"_id": oid, "owner_id": request.user_id})
        if not item:
            return jsonify({"error": "Item not found"}), 404

        allowed = ALLOWED_TRANSITIONS.get(item["status"], [])
        if new_status not in allowed:
            return jsonify({"error": f"Invalid transition from {item['status']} to {new_status}"}), 400

        history_entry = add_history(item, f"{item['status']} -> {new_status}")
        db.items.update_one(
            {"_id": item["_id"]},
            {
                "$set": {"status": new_status, "updated_at": datetime.datetime.utcnow()},
                "$push": {"history": history_entry},
            },
        )
        item["status"] = new_status
        return jsonify(serialize_item(item, request, db))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/<item_id>/qr", methods=["GET"])
@auth_required
def download_qr(item_id):
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        oid = _oid(item_id)
        if not oid:
            return jsonify({"error": "Invalid item id"}), 400
        item = db.items.find_one({"_id": oid, "owner_id": request.user_id})
        if not item:
            return jsonify({"error": "Item not found"}), 404
        ensure_qr_url(item, db, request)

        qr_png = generate_qr_png(item["qr_token"], request)
        return send_file(
            qr_png,
            mimetype="image/png",
            as_attachment=True,
            download_name=f"{item['name']}_qr.png",
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/qr/<qr_token>/public", methods=["GET"])
def public_item_qr(qr_token):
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


def serialize_item(item, request=None, db=None):
    qr_url = ensure_qr_url(item, db=db, request=request)
    return {
        "id": str(item["_id"]),
        "name": item.get("name"),
        "description": item.get("description", ""),
        "status": item.get("status"),
        "qr_token": item.get("qr_token"),
        "qr_url": qr_url,
        "created_at": item.get("created_at").isoformat() if item.get("created_at") else None,
        "updated_at": item.get("updated_at").isoformat() if item.get("updated_at") else None,
        "history": [
            {
                "action": h.get("action"),
                "note": h.get("note", ""),
                "timestamp": h.get("timestamp").isoformat() if h.get("timestamp") else None,
            }
            for h in item.get("history", [])
        ],
    }


def serialize_message(message):
    return {
        "id": str(message.get("_id")),
        "message": message.get("message"),
        "contact": message.get("contact"),
        "created_at": message.get("created_at").isoformat() if message.get("created_at") else None,
    }

