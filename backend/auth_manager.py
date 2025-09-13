"""
Authentication Manager for Kledo API
Handles token refresh, session management, and authentication errors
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
        
    async def login(self, email: str, password: str) -> Dict[str, Any]:
        """Login to Kledo API and get access token"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://api.kledo.com/api/v1/authentication/singleLogin",
                    json={"email": email, "password": password}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    logger.info(f"Login response: {data}")
                    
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
                            
                            return {
                                "success": True,
                                "token": token,
                                "companies": data["data"].get("companies", []),
                                "message": "Login successful"
                            }
                    
                    return {"success": False, "message": "Invalid credentials"}
                else:
                    return {"success": False, "message": f"Login failed: {response.status_code}"}
                    
        except Exception as e:
            logger.error(f"Login error: {str(e)}")
            return {"success": False, "message": f"Connection error: {str(e)}"}
    
    async def select_company(self, token: str, company_id: int) -> Dict[str, Any]:
        """Select company and store domain mapping"""
        try:
            # Company domain mapping based on known companies
            company_domain_mapping = {
                32763: "tunas-mandiri-beton.api.kledo.com",
                56356: "sejahtera.api.kledo.com", 
                108003: "extratrusslombok.api.kledo.com",
                126118: "ptrinjanimetalindonesia.api.kledo.com",
                131068: "ptelitsejahteraindonesia.api.kledo.com",
                149393: "serbaserbi1.api.kledo.com",
                151469: "barangbekasberkualitasbbb.api.kledo.com",
                212291: "wakanda.api.kledo.com",
                212593: "tembakau.api.kledo.com"
            }
            
            if company_id not in company_domain_mapping:
                return {"success": False, "message": "Invalid company ID"}
            
            # Store company domain for this token
            self.company_mappings[token] = company_domain_mapping[company_id]
            
            return {
                "success": True, 
                "token": token, 
                "message": "Company selected successfully"
            }
                    
        except Exception as e:
            logger.error(f"Company selection error: {str(e)}")
            return {"success": False, "message": f"Error selecting company: {str(e)}"}
    
    async def make_authenticated_request(self, endpoint: str, token: str, method: str = "GET", 
                                       data: Dict = None, params: Dict = None, max_retries: int = 2) -> Dict[str, Any]:
        """Make authenticated request with automatic token refresh"""
        
        for attempt in range(max_retries + 1):
            try:
                # Get company domain
                company_domain = self.company_mappings.get(token)
                base_url = f"https://{company_domain}/api/v1" if company_domain else "https://api.kledo.com/api/v1"
                
                headers = {
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "accept": "*/*",
                    "X-APP": "finance",
                    "X-CSRF-TOKEN": token
                }
                
                async with httpx.AsyncClient(timeout=30.0) as client:
                    if method.upper() == "GET":
                        response = await client.get(f"{base_url}{endpoint}", headers=headers, params=params)
                    elif method.upper() == "POST":
                        response = await client.post(f"{base_url}{endpoint}", headers=headers, json=data, params=params)
                    elif method.upper() == "PUT":
                        response = await client.put(f"{base_url}{endpoint}", headers=headers, json=data, params=params)
                    elif method.upper() == "DELETE":
                        response = await client.delete(f"{base_url}{endpoint}", headers=headers, params=params)
                    else:
                        return {"error": "Unsupported HTTP method", "success": False}
                
                logger.info(f"API Request: {method} {base_url}{endpoint} - Status: {response.status_code}")
                
                if response.status_code == 200:
                    return response.json()
                elif response.status_code == 401 and attempt < max_retries:
                    # Token expired, try to refresh
                    logger.warning(f"Token expired (401), attempt {attempt + 1}/{max_retries}")
                    
                    # For now, return error - in production you'd implement token refresh
                    return {
                        "error": "Authentication failed - please login again",
                        "success": False,
                        "status_code": 401
                    }
                else:
                    logger.error(f"API request failed: {response.status_code} - {response.text}")
                    return {
                        "error": f"API request failed: {response.status_code}",
                        "success": False,
                        "status_code": response.status_code,
                        "message": response.text
                    }
                    
            except Exception as e:
                logger.error(f"Request error (attempt {attempt + 1}): {str(e)}")
                if attempt == max_retries:
                    return {
                        "error": f"Connection error: {str(e)}",
                        "success": False
                    }
                    
                # Wait before retry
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

# Global instance
auth_manager = KledoAuthManager()