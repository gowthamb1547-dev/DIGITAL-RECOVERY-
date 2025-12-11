import os
import logging
import time
import atexit
from types import SimpleNamespace
from pymongo import MongoClient
from pymongo.errors import (
    PyMongoError,
    ConnectionFailure,
    ConfigurationError,
    OperationFailure,
    ServerSelectionTimeoutError
)

logger = logging.getLogger(__name__)

# Global client instance with connection pooling
_client = None

def _get_client(uri: str, max_retries: int = 3, base_delay: float = 1.0) -> MongoClient:
    """Create a MongoDB client with retry logic and connection pooling."""
    global _client
    
    if _client is not None:
        try:
            _client.admin.command('ping')
            return _client
        except PyMongoError:
            logger.warning("Existing MongoDB connection failed, reconnecting...")
    
    last_error = None
    for attempt in range(1, max_retries + 1):
        try:
            _client = MongoClient(
                uri,
                serverSelectionTimeoutMS=15000,
                connectTimeoutMS=10000,
                socketTimeoutMS=30000,
                maxPoolSize=50,
                minPoolSize=5,
                maxIdleTimeMS=30000,
                retryWrites=True,
                retryReads=True,
                uuidRepresentation="standard",
                appname="sdorp-backend"
            )
            # Test the connection
            _client.admin.command('ping')
            logger.info("Successfully connected to MongoDB")
            return _client
            
        except (ConnectionFailure, ServerSelectionTimeoutError) as e:
            last_error = e
            delay = min(base_delay * (2 ** (attempt - 1)), 30)  # Exponential backoff with max 30s
            logger.warning(
                f"MongoDB connection attempt {attempt}/{max_retries} failed: {e}. "
                f"Retrying in {delay:.1f}s..."
            )
            time.sleep(delay)
        except ConfigurationError as e:
            last_error = e
            logger.error(f"MongoDB configuration error: {e}")
            break
        except Exception as e:
            last_error = e
            logger.error(f"Unexpected error connecting to MongoDB: {e}")
            break
    
    logger.error(f"Failed to connect to MongoDB after {max_retries} attempts: {last_error}")
    return None

def _close_connections():
    """Safely close all database connections."""
    global _client, _db
    if _client:
        try:
            _client.close()
            logger.info("MongoDB connections closed")
        except Exception as e:
            logger.error(f"Error closing MongoDB connections: {e}")
        finally:
            _client = None

def get_db():
    """Get database instance with connection pooling and error handling."""
    mongo_uri = os.getenv("MONGO_URI") or os.getenv("MONGO_URL")
    
    if not mongo_uri:
        logger.error("MongoDB URI not configured. Set MONGO_URI environment variable.")
        return SimpleNamespace(
            available=False,
            error="Database not configured"
        )
    
    try:
        client = _get_client(mongo_uri)
        if not client:
            return SimpleNamespace(
                available=False,
                error="Failed to connect to database"
            )
            
        # Extract database name from URI or use default
        db_name = mongo_uri.rsplit("/", 1)[-1].split("?")[0] or "item-tracker"
        db = client[db_name]
        
        # Add availability flag and ensure collections exist
        db.available = True
        
        # Test the connection with a simple operation
        db.command('ping')
        
        return db
        
    except OperationFailure as e:
        logger.error(f"MongoDB operation failed: {e}")
        return SimpleNamespace(
            available=False,
            error="Database operation failed",
            details=str(e)
        )
    except Exception as e:
        logger.error(f"Unexpected error accessing database: {e}")
        return SimpleNamespace(
            available=False,
            error="Database connection error",
            details=str(e)
        )

