"""
Enhanced Authentication Manager for Kledo API
Handles token refresh, session management, and authentication errors
Based on tunas-mandiri-beton.api.kledo.com API documentation
"""
import asyncio
import httpx
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
import os

logger = logging.getLogger(__name__)

class KledoAuthManager:
    def __init__(self):
        self.tokens = {}  # user_id -> token_data
        self.company_mappings = {}  # token -> company_domain
        self.refresh_locks = {}  # token -> asyncio.Lock
        self.base_company_url = "https://tunas-mandiri-beton.api.kledo.com"
        
    async def login(self, email: str, password: str) -> Dict[str, Any]:
        """Login to Kledo API and get access token"""
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                # Use global login endpoint first
                response = await client.post(
                    "https://api.kledo.com/api/v1/authentication/singleLogin",
                    json={"email": email, "password": password}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    logger.info(f"Login response received: {data.get('success', False)}")
                    
                    if data.get("success"):
                        # Extract token from nested response
                        if "data" in data and "data" in data["data"] and "access_token" in data["data"]["data"]:
                            token = data["data"]["data"]["access_token"]
                            expires_at = datetime.now() + timedelta(hours=24)  # Estimate
                            
                            # Store token data
                            self.tokens[email] = {
                                "token": token,
                                "expires_at": expires_at,
                                "refresh_token": None,
                                "companies": data["data"].get("companies", [])
                            }
                            
                            # Auto-select company if only one available
                            companies = data["data"].get("companies", [])
                            selected_company = None
                            
                            if len(companies) == 1:
                                selected_company = companies[0]
                                self.company_mappings[token] = self.base_company_url
                            elif len(companies) > 1:
                                # Look for TUNAS MANDIRI BETON
                                for company in companies:
                                    if company.get("name") == "TUNAS MANDIRI BETON":
                                        selected_company = company
                                        self.company_mappings[token] = self.base_company_url
                                        break
                            
                            return {
                                "success": True,
                                "token": token,
                                "companies": companies,
                                "selected_company": selected_company,
                                "message": "Login successful"
                            }
                    
                    return {"success": False, "message": "Invalid credentials"}
                else:
                    logger.error(f"Login failed with status: {response.status_code}")
                    return {"success": False, "message": f"Login failed: {response.status_code}"}
                    
        except Exception as e:
            logger.error(f"Login error: {str(e)}")
            return {"success": False, "message": f"Connection error: {str(e)}"}
    
    async def select_company(self, token: str, company_id: int) -> Dict[str, Any]:
        """Select company and store domain mapping"""
        try:
            # For TUNAS MANDIRI BETON, always use the base company URL
            if company_id == 32763:  # TUNAS MANDIRI BETON ID
                self.company_mappings[token] = self.base_company_url
                return {
                    "success": True, 
                    "token": token, 
                    "message": "Company selected successfully"
                }
            else:
                return {"success": False, "message": "Only TUNAS MANDIRI BETON is supported"}
                    
        except Exception as e:
            logger.error(f"Company selection error: {str(e)}")
            return {"success": False, "message": f"Error selecting company: {str(e)}"}
    
    async def refresh_token_if_needed(self, token: str) -> Optional[str]:
        """Check if token needs refresh and refresh if necessary"""
        try:
            # For now, we don't have refresh token mechanism from Kledo
            # We'll detect 401 errors and handle re-authentication at the request level
            return token
        except Exception as e:
            logger.error(f"Token refresh error: {str(e)}")
            return None
    
    async def make_authenticated_request(self, endpoint: str, token: str, method: str = "GET", 
                                       data: Dict = None, params: Dict = None, max_retries: int = 1) -> Dict[str, Any]:
        """Make authenticated request with improved error handling"""
        
        for attempt in range(max_retries + 1):
            try:
                # Get company domain - always use tunas-mandiri-beton for this implementation
                base_url = f"{self.base_company_url}/api/v1"
                
                headers = {
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "accept": "*/*",
                    "User-Agent": "Kledo-Dashboard/1.0"
                }
                
                # Add X-CSRF-TOKEN only for state-changing operations
                if method.upper() in ["POST", "PUT", "DELETE", "PATCH"]:
                    headers["X-CSRF-TOKEN"] = token
                
                url = f"{base_url}{endpoint}"
                logger.info(f"Making API request: {method} {url}")
                
                async with httpx.AsyncClient(timeout=30.0) as client:
                    if method.upper() == "GET":
                        response = await client.get(url, headers=headers, params=params)
                    elif method.upper() == "POST":
                        response = await client.post(url, headers=headers, json=data, params=params)
                    elif method.upper() == "PUT":
                        response = await client.put(url, headers=headers, json=data, params=params)
                    elif method.upper() == "DELETE":
                        response = await client.delete(url, headers=headers, params=params)
                    elif method.upper() == "PATCH":
                        response = await client.patch(url, headers=headers, json=data, params=params)
                    else:
                        return {"error": "Unsupported HTTP method", "success": False}
                
                logger.info(f"API Response: {response.status_code} for {endpoint}")
                
                if response.status_code == 200:
                    try:
                        result = response.json()
                        # Kledo API always returns JSON
                        return result
                    except Exception as json_error:
                        logger.error(f"JSON parsing error: {str(json_error)}")
                        return {
                            "error": "Invalid JSON response",
                            "success": False,
                            "raw_response": response.text[:500]
                        }
                
                elif response.status_code == 401:
                    # Token expired or invalid
                    logger.warning(f"Authentication failed (401) for {endpoint}")
                    
                    # Try to get more specific error message
                    try:
                        error_data = response.json()
                        error_message = error_data.get("message", "Authentication failed")
                    except:
                        error_message = "Authentication failed - please login again"
                    
                    return {
                        "error": error_message,
                        "success": False,
                        "status_code": 401,
                        "needs_reauth": True
                    }
                
                elif response.status_code == 404:
                    logger.warning(f"Endpoint not found (404): {endpoint}")
                    return {
                        "error": f"Endpoint not found: {endpoint}",
                        "success": False,
                        "status_code": 404
                    }
                
                elif response.status_code == 422:
                    # Validation error
                    try:
                        error_data = response.json()
                        return {
                            "error": "Validation error",
                            "success": False,
                            "status_code": 422,
                            "validation_errors": error_data
                        }
                    except:
                        return {
                            "error": "Validation error",
                            "success": False,
                            "status_code": 422
                        }
                
                else:
                    logger.error(f"API request failed: {response.status_code} - {response.text[:200]}")
                    return {
                        "error": f"API request failed: {response.status_code}",
                        "success": False,
                        "status_code": response.status_code,
                        "message": response.text[:200]
                    }
                    
            except httpx.TimeoutException:
                logger.error(f"Request timeout (attempt {attempt + 1}) for {endpoint}")
                if attempt == max_retries:
                    return {
                        "error": "Request timeout",
                        "success": False
                    }
                await asyncio.sleep(2)
                
            except Exception as e:
                logger.error(f"Request error (attempt {attempt + 1}): {str(e)}")
                if attempt == max_retries:
                    return {
                        "error": f"Connection error: {str(e)}",
                        "success": False
                    }
                await asyncio.sleep(1)
        
        return {"error": "Max retries exceeded", "success": False}
    
    async def logout(self, token: str) -> Dict[str, Any]:
        """Logout from Kledo API"""
        try:
            # Remove token from local storage
            for email, token_data in list(self.tokens.items()):
                if token_data["token"] == token:
                    del self.tokens[email]
                    break
            
            if token in self.company_mappings:
                del self.company_mappings[token]
            
            # Call Kledo logout endpoint
            result = await self.make_authenticated_request("/authentication/logout", token, "POST")
            
            return {"success": True, "message": "Logged out successfully"}
            
        except Exception as e:
            logger.error(f"Logout error: {str(e)}")
            return {"success": False, "message": f"Logout error: {str(e)}"}
    
    def is_authenticated(self, token: str) -> bool:
        """Check if token is valid and not expired"""
        if not token or token not in self.company_mappings:
            return False
        
        # For now, assume token is valid if it's in our mapping
        # In production, you'd check expiration time
        return True

# Global instance
auth_manager = KledoAuthManager()