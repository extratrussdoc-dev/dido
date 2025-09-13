from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
import httpx
import json
from datetime import datetime, timezone

# Store company domain per user session (in production, use proper session management)
user_company_mapping = {}

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# Kledo API Configuration
KLEDO_BASE_URL = "https://tunas-mandiri-beton.api.kledo.com/api/v1"

# Models
class KledoLoginRequest(BaseModel):
    email: str
    password: str

class KledoTokenResponse(BaseModel):
    success: bool
    token: Optional[str] = None
    message: str

class DashboardStats(BaseModel):
    total_invoices: int = 0
    total_purchases: int = 0
    total_expenses: int = 0
    total_contacts: int = 0
    total_products: int = 0

# Utility function to make authenticated requests to Kledo API
async def make_kledo_request(endpoint: str, token: str, method: str = "GET", data: Dict = None):
    # Get company domain from user mapping
    company_domain = user_company_mapping.get(token)
    base_url = f"https://{company_domain}/api/v1" if company_domain else KLEDO_BASE_URL
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    async with httpx.AsyncClient() as client:
        try:
            if method == "GET":
                response = await client.get(f"{base_url}{endpoint}", headers=headers)
            elif method == "POST":
                response = await client.post(f"{base_url}{endpoint}", headers=headers, json=data)
            
            if response.status_code == 200:
                return response.json()
            else:
                return {"error": f"API Error: {response.status_code}", "detail": response.text}
        except Exception as e:
            return {"error": "Connection failed", "detail": str(e)}

# Additional Models for company selection
class CompanyInfo(BaseModel):
    id: int
    name: str
    domain: str
    logo: Optional[str] = None

class LoginResponseData(BaseModel):
    success: bool
    token: Optional[str] = None
    companies: Optional[List[CompanyInfo]] = None
    message: str

class CompanySelectionRequest(BaseModel):
    company_id: int
    token: str

# Authentication endpoints
@api_router.post("/kledo/login", response_model=LoginResponseData)
async def kledo_login(credentials: KledoLoginRequest):
    """Login to Kledo API and get access token with company selection"""
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{KLEDO_BASE_URL}/authentication/singleLogin",
                json={"email": credentials.email, "password": credentials.password}
            )
            
            if response.status_code == 200:
                data = response.json()
                print(f"Login response: {data}")  # Debug log
                
                if data.get("success"):
                    # Access token is in data.data.access_token
                    if "data" in data and "data" in data["data"] and "access_token" in data["data"]["data"]:
                        token = data["data"]["data"]["access_token"]
                        
                        # Check if there are multiple companies
                        if "companies" in data["data"] and len(data["data"]["companies"]) > 1:
                            companies = []
                            for company in data["data"]["companies"]:
                                companies.append(CompanyInfo(
                                    id=company.get("company_id"),
                                    name=company.get("name", ""),
                                    domain=company.get("endpoint", ""),
                                    logo=company.get("logo")
                                ))
                            
                            return LoginResponseData(
                                success=True, 
                                companies=companies, 
                                token=token,  # Also return token for company selection later
                                message="Multiple companies found. Please select a company."
                            )
                        else:
                            # Single company, return token directly
                            return LoginResponseData(success=True, token=token, message="Login successful")
                    
                    else:
                        return LoginResponseData(success=False, message="Token not found in response")
                else:
                    return LoginResponseData(success=False, message="Invalid credentials")
            else:
                return LoginResponseData(success=False, message="Login failed")
    except Exception as e:
        return LoginResponseData(success=False, message=f"Connection error: {str(e)}")

@api_router.post("/kledo/select-company")
async def select_company(company_data: CompanySelectionRequest):
    """Select company and store company domain for API calls"""
    try:
        # Extract company info from stored companies data
        # In a real implementation, you'd need to validate the token and get companies again
        # For now, we'll use the company_id to determine the domain based on known company mapping
        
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
        
        if company_data.company_id not in company_domain_mapping:
            raise HTTPException(status_code=400, detail="Invalid company ID")
        
        # Store company domain for this token/user (in production, use proper session management)
        user_company_mapping[company_data.token] = company_domain_mapping[company_data.company_id]
        
        return {"success": True, "token": company_data.token, "message": "Company selected successfully"}
                
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error selecting company: {str(e)}")

# Dashboard endpoint
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get dashboard statistics from Kledo API"""
    token = credentials.credentials
    
    # Get various counts from different endpoints
    stats = DashboardStats()
    
    # Get invoices count
    invoices = await make_kledo_request("/finance/invoice", token)
    if "data" in invoices and isinstance(invoices["data"], list):
        stats.total_invoices = len(invoices["data"])
    
    # Get purchases count
    purchases = await make_kledo_request("/finance/purchase/invoice", token)
    if "data" in purchases and isinstance(purchases["data"], list):
        stats.total_purchases = len(purchases["data"])
    
    # Get expenses count
    expenses = await make_kledo_request("/finance/expense", token)
    if "data" in expenses and isinstance(expenses["data"], list):
        stats.total_expenses = len(expenses["data"])
    
    # Get contacts count
    contacts = await make_kledo_request("/finance/contact", token)
    if "data" in contacts and isinstance(contacts["data"], list):
        stats.total_contacts = len(contacts["data"])
    
    # Get products count
    products = await make_kledo_request("/finance/product", token)
    if "data" in products and isinstance(products["data"], list):
        stats.total_products = len(products["data"])
    
    return stats

# Penjualan (Sales/Invoices)
@api_router.get("/sales/invoices")
async def get_sales_invoices(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all sales invoices"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/invoice", token)
    return result

# Pembelian (Purchases)
@api_router.get("/purchases/invoices")
async def get_purchase_invoices(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all purchase invoices"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/purchase/invoice", token)
    return result

# Biaya (Expenses)
@api_router.get("/expenses")
async def get_expenses(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all expenses"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/expense", token)
    return result

# Kontak (Contacts)
@api_router.get("/contacts")
async def get_contacts(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all contacts"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/contact", token)
    return result

# Inventori (Products)
@api_router.get("/inventory/products")
async def get_inventory_products(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all products"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/product", token)
    return result

# Bank Transactions
@api_router.get("/bank/transactions")
async def get_bank_transactions(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get bank transactions"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/bank/transaction", token)
    return result

# Laporan (Reports)
@api_router.get("/reports/finance")
async def get_finance_reports(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get finance reports"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/reporting", token)
    return result

# Generic endpoint to fetch any Kledo API data
@api_router.get("/kledo/fetch")
async def fetch_kledo_data(endpoint: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Generic endpoint to fetch data from any Kledo API endpoint"""
    token = credentials.credentials
    if not endpoint.startswith("/"):
        endpoint = "/" + endpoint
    result = await make_kledo_request(endpoint, token)
    return result

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()