import os
import sys
import logging
from functools import wraps
from http import HTTPStatus
from flask import Flask, jsonify, request, g
from flask_cors import CORS
from dotenv import load_dotenv
from werkzeug.exceptions import HTTPException

from backend.utils.logger import configure_logging
from backend.db import get_db
from backend.routes import auth_routes, item_routes, public_routes

# Load environment variables
load_dotenv()

# Configure logging
logger = configure_logging()

# Constants
DEFAULT_CONFIG = {
    'MAX_CONTENT_LENGTH': 16 * 1024 * 1024,  # 16MB max upload size
    'JSON_SORT_KEYS': False,
    'JSONIFY_PRETTYPRINT_REGULAR': False,
    'TRAP_HTTP_EXCEPTIONS': True,
    'PROPAGATE_EXCEPTIONS': True
}

def create_app():
    """Create and configure the Flask application."""
    app = Flask(__name__)
    
    # Load configuration
    app.config.update(DEFAULT_CONFIG)
    
    # Configure CORS
    frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:5173')
    allowed_origins = [
        frontend_url,
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
    ]
    
    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": allowed_origins,
                "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
                "supports_credentials": True,
                "expose_headers": ["Content-Range", "X-Total-Count"],
                "max_age": 600  # 10 minutes
            }
        },
        supports_credentials=True
    )
    
    # Add CORS headers to all responses
    @app.after_request
    def after_request(response):
        response.headers.add('Access-Control-Allow-Origin', frontend_url)
        response.headers.add('Access-Control-Allow-Credentials', 'true')
        response.headers.add('Access-Control-Allow-redentials', 'true')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
        return response

    # Database connection check
    @app.before_first_request
    def initialize_database():
        """Initialize database connection and verify connectivity."""
        db = get_db()
        if not getattr(db, 'available', False):
            logger.error("Failed to initialize database connection")
        else:
            logger.info("Database connection established successfully")

    # Register blueprints
    app.register_blueprint(auth_routes.bp, url_prefix='/api/auth')
    app.register_blueprint(item_routes.bp, url_prefix='/api/items')
    app.register_blueprint(public_routes.bp, url_prefix='/api')

    # Health check endpoint
    @app.route('/health', methods=['GET'])
    def health():
        """Health check endpoint."""
        db_status = {
            'database': 'connected' if getattr(get_db(), 'available', False) else 'disconnected'
        }
        return jsonify({
            'status': 'ok',
            'version': '1.0.0',
            'environment': os.getenv('FLASK_ENV', 'development'),
            **db_status
        })

    # Global error handlers
    @app.errorhandler(400)
    def bad_request_error(error):
        return jsonify({
            'error': 'Bad Request',
            'message': str(error) if str(error) else 'The request was malformed or invalid.'
        }), HTTPStatus.BAD_REQUEST

    @app.errorhandler(401)
    def unauthorized_error(error):
        return jsonify({
            'error': 'Unauthorized',
            'message': 'Authentication is required to access this resource.'
        }), HTTPStatus.UNAUTHORIZED

    @app.errorhandler(403)
    def forbidden_error(error):
        return jsonify({
            'error': 'Forbidden',
            'message': 'You do not have permission to access this resource.'
        }), HTTPStatus.FORBIDDEN

    @app.errorhandler(404)
    def not_found_error(error):
        return jsonify({
            'error': 'Not Found',
            'message': 'The requested resource was not found.'
        }), HTTPStatus.NOT_FOUND

    @app.errorhandler(405)
    def method_not_allowed_error(error):
        return jsonify({
            'error': 'Method Not Allowed',
            'message': 'The method is not allowed for the requested URL.'
        }), HTTPStatus.METHOD_NOT_ALLOWED

    @app.errorhandler(413)
    def request_entity_too_large_error(error):
        return jsonify({
            'error': 'Request Entity Too Large',
            'message': 'The request exceeds the maximum allowed size.'
        }), HTTPStatus.REQUEST_ENTITY_TOO_LARGE

    @app.errorhandler(429)
    def too_many_requests_error(error):
        return jsonify({
            'error': 'Too Many Requests',
            'message': 'Too many requests, please try again later.'
        }), HTTPStatus.TOO_MANY_REQUESTS

    @app.errorhandler(500)
    def internal_server_error(error):
        logger.error(f"Internal Server Error: {error}", exc_info=True)
        return jsonify({
            'error': 'Internal Server Error',
            'message': 'An unexpected error occurred. Please try again later.'
        }), HTTPStatus.INTERNAL_SERVER_ERROR

    @app.errorhandler(HTTPException)
    def handle_http_exception(error):
        """Handle all other HTTP exceptions."""
        response = {
            'error': error.name,
            'message': error.description if error.description else str(error)
        }
        if hasattr(error, 'data') and isinstance(error.data, dict):
            response.update(error.data)
        return jsonify(response), error.code if hasattr(error, 'code') else 500

    @app.errorhandler(Exception)
    def handle_exception(error):
        """Handle all other exceptions."""
        logger.exception("Unhandled exception occurred")
        return jsonify({
            'error': 'Internal Server Error',
            'message': 'An unexpected error occurred. Please try again later.'
        }), HTTPStatus.INTERNAL_SERVER_ERROR

    # Request logging
    @app.before_request
    def log_request_info():
        g.request_start_time = time.time()
        logger.info(f"Request: {request.method} {request.path}")

    @app.after_request
    def log_response_info(response):
        duration = (time.time() - g.get('request_start_time', 0)) * 1000  # in ms
        logger.info(f"Response: {request.method} {request.path} - {response.status_code} ({duration:.2f}ms)")
        return response

    return app

    return app


app = create_app()


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    sys.path.append(os.path.dirname(__file__))
    try:
        logger.info(f"Starting server on port {port}")
        app.run(host="0.0.0.0", port=port, debug=False)
    except Exception as e:
        logger.error(f"Failed to start server: {e}")
        raise

