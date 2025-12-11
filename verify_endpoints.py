"""
Script to verify backend endpoints are functioning correctly.
Exits with non-zero status if any test fails.
"""
import sys
import requests
from urllib.parse import urljoin

def test_endpoint(url, method='GET', json=None, expected_status=200):
    """Test a single endpoint and return success status."""
    try:
        if method.upper() == 'GET':
            response = requests.get(url, timeout=5)
        elif method.upper() == 'POST':
            response = requests.post(url, json=json, timeout=5)
        else:
            print(f"❌ Unsupported method: {method}")
            return False
            
        if response.status_code == expected_status:
            print(f"✅ {method} {url} - {response.status_code}")
            return True
        else:
            print(f"❌ {method} {url} - Expected {expected_status}, got {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ {method} {url} - Failed: {str(e)}")
        return False

def main():
    """Test all endpoints and exit with appropriate status code."""
    base_url = "http://localhost:5000"
    success = True
    
    # Test health check endpoint
    if not test_endpoint(f"{base_url}/healthz"):
        success = False
    
    # Test API endpoints
    endpoints = [
        ('/api/health', 'GET'),
        ('/api/items', 'GET'),
    ]
    
    for endpoint, method in endpoints:
        if not test_endpoint(urljoin(base_url, endpoint), method=method):
            success = False
    
    if not success:
        print("\n❌ Some tests failed")
        sys.exit(1)
    
    print("\n✅ All tests passed")
    sys.exit(0)

if __name__ == "__main__":
    main()
