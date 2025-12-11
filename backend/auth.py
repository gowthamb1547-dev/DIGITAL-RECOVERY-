import os
import datetime
from functools import wraps
from flask import request, jsonify
import jwt
from bson import ObjectId


def generate_token(user_id):
    secret = os.getenv("JWT_SECRET", "supersecretjwt")
    payload = {
        "sub": str(user_id),
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=12),
    }
    return jwt.encode(payload, secret, algorithm="HS256")


def decode_token(token):
    secret = os.getenv("JWT_SECRET", "supersecretjwt")
    return jwt.decode(token, secret, algorithms=["HS256"])


def auth_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            auth_header = request.headers.get("Authorization", "")
            if not auth_header.startswith("Bearer "):
                return jsonify({"error": "Unauthorized"}), 401
            token = auth_header.split(" ")[1]
            try:
                data = decode_token(token)
                request.user_id = ObjectId(data["sub"])
            except Exception as e:
                return jsonify({"error": "Invalid or expired token", "details": str(e)}), 401
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({"error": "Authentication error", "details": str(e)}), 500

    return decorated

