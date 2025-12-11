"""
SDORP Backend Package

This module initializes the Flask application and provides the 'app' instance.
"""
import os
from flask import Flask
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

def create_app():
    """Create and configure the Flask application."""
    app = Flask(__name__)
    
    # Load configuration from environment variables
    app.config.update(
        SECRET_KEY=os.getenv('SECRET_KEY', 'dev-key-please-change-in-production'),
        MONGO_URI=os.getenv('MONGO_URI'),
        JWT_SECRET_KEY=os.getenv('JWT_SECRET', 'jwt-secret-please-change-in-production'),
        JWT_ACCESS_TOKEN_EXPIRES=3600,  # 1 hour
        JWT_REFRESH_TOKEN_EXPIRES=2592000,  # 30 days
    )
    
    # Initialize extensions
    from .db import init_db
    init_db(app)
    
    # Register blueprints
    from .routes import auth_routes, item_routes, public_routes
    app.register_blueprint(auth_routes.bp, url_prefix='/api/auth')
    app.register_blueprint(item_routes.bp, url_prefix='/api/items')
    app.register_blueprint(public_routes.bp, url_prefix='/api')
    
    # Add health check endpoint
    @app.route('/healthz')
    def health_check():
        from .db import get_db
        db = get_db()
        return {'status': 'ok', 'db_connected': db is not None}
    
    return app

# Create app instance
app = create_app()

# Run the application if this file is executed directly
if __name__ == '__main__':
    import os
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=os.getenv('FLASK_DEBUG', 'false').lower() == 'true')
