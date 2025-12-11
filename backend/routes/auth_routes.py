import datetime
import bcrypt
from bson import ObjectId
from flask import Blueprint, request, jsonify

from backend.db import get_db
from backend.auth import generate_token, auth_required


bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _db_ready(db):
    return hasattr(db, "users") and getattr(db, "available", True)


@bp.route("/register", methods=["POST"])
def register():
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        data = request.get_json() or {}
        name = data.get("name", "").strip()
        email = data.get("email", "").lower().strip()
        password = data.get("password", "")

        if not (name and email and password):
            return jsonify({"error": "Name, email, and password are required"}), 400

        if db.users.find_one({"email": email}):
            return jsonify({"error": "Email already registered"}), 400

        hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt())
        user = {
            "name": name,
            "email": email,
            "password": hashed,
            "created_at": datetime.datetime.utcnow(),
        }
        result = db.users.insert_one(user)
        token = generate_token(result.inserted_id)
        return jsonify({"token": token, "user": {"id": str(result.inserted_id), "name": name, "email": email}}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@bp.route("/login", methods=["POST"])
def login():
    try:
        # Validate input
        if not request.is_json:
            return jsonify({"error": "Request must be JSON"}), 400
            
        data = request.get_json() or {}
        email = data.get("email", "").strip()
        password = data.get("password", "")
        
        if not email or not password:
            return jsonify({"error": "Email and password are required"}), 400
        
        email = email.lower().strip()
        
        # Get database connection
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        
        # Find user
        user = db.users.find_one({"email": email})
        if not user:
            return jsonify({"error": "Invalid credentials"}), 401
        
        # Check password
        try:
            if not bcrypt.checkpw(password.encode("utf-8"), user["password"]):
                return jsonify({"error": "Invalid credentials"}), 401
        except Exception as e:
            return jsonify({"error": "Invalid credentials"}), 401
        
        # Generate token
        try:
            token = generate_token(user["_id"])
        except Exception as e:
            return jsonify({"error": "Failed to generate token", "details": str(e)}), 500
        
        # Return success
        return jsonify(
            {
                "token": token,
                "user": {
                    "id": str(user["_id"]),
                    "name": user["name"],
                    "email": user["email"],
                },
            }
        )
    except ValueError as e:
        return jsonify({"error": "Database connection error", "details": str(e)}), 503
    except Exception as e:
        import traceback
        error_details = str(e)
        return jsonify({"error": "Login failed", "details": error_details}), 500


@bp.route("/me", methods=["GET"])
@auth_required
def me():
    try:
        db = get_db()
        if not _db_ready(db):
            return jsonify({"error": "Database unavailable"}), 503
        user = db.users.find_one({"_id": request.user_id})
        if not user:
            return jsonify({"error": "User not found"}), 404
        return jsonify({"id": str(user["_id"]), "name": user["name"], "email": user["email"]})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

