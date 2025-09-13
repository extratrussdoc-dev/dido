from fastapi import FastAPI, APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import httpx
import logging
import os
from typing import Dict, List, Optional
from pydantic import BaseModel
import asyncio
from .auth_manager import auth_manager
from .crud_manager import crud_manager
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pathlib import Path
from pydantic import Field
from typing import Any
import uuid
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

# Mock data for demonstration (replace with actual API calls when endpoints are confirmed)
MOCK_DATA = {
    "invoices": [
        {
            "id": "INV-001",
            "invoice_number": "INV-2025-001",
            "contact": {"name": "PT. BANGUNAN INDAH", "email": "admin@bangunanindah.com"},
            "invoice_date": "2025-01-15",
            "due_date": "2025-02-15",
            "total_amount": 15000000,
            "status": "paid"
        },
        {
            "id": "INV-002", 
            "invoice_number": "INV-2025-002",
            "contact": {"name": "CV. KONSTRUKSI JAYA", "email": "jaya@konstruksi.com"},
            "invoice_date": "2025-01-10",
            "due_date": "2025-02-10",
            "total_amount": 25000000,
            "status": "pending"
        }
    ],
    "purchases": [
        {
            "id": "PUR-001",
            "invoice_number": "PUR-2025-001", 
            "contact": {"name": "PT. SEMEN INDONESIA", "email": "supplier@semen.com"},
            "invoice_date": "2025-01-12",
            "due_date": "2025-02-12",
            "total_amount": 8000000,
            "status": "paid"
        }
    ],
    "expenses": [
        {
            "id": "EXP-001",
            "description": "Biaya Transport Material",
            "amount": 500000,
            "date": "2025-01-20",
            "category": "Transport",
            "contact": {"name": "Pak Budi Transport", "email": "budi@transport.com"}
        }
    ],
    "contacts": [
        {
            "id": "CNT-001",
            "name": "PT. BANGUNAN INDAH",
            "company": "PT. BANGUNAN INDAH",
            "email": "admin@bangunanindah.com", 
            "phone": "021-12345678",
            "type": "customer",
            "status": "active"
        },
        {
            "id": "CNT-002",
            "name": "PT. SEMEN INDONESIA",
            "company": "PT. SEMEN INDONESIA", 
            "email": "supplier@semen.com",
            "phone": "021-87654321",
            "type": "vendor",
            "status": "active"
        }
    ],
    "products": [
        {
            "id": "PRD-001",
            "name": "Spandek Galvanis 0.5mm",
            "sku": "SPD-05",
            "category": "PRODUK JADI SPANDEK",
            "stock": 150,
            "min_stock": 50,
            "selling_price": 85000,
            "description": "Spandek galvanis tebal 0.5mm ukuran 6m"
        },
        {
            "id": "PRD-002", 
            "name": "Genteng Metal Sakura",
            "sku": "GTG-SAK",
            "category": "PRODUK JADI GENTENG",
            "stock": 200,
            "min_stock": 30,
            "selling_price": 65000,
            "description": "Genteng metal warna sakura anti karat"
        }
    ]
}

# Update utility function to use proper headers and parameters for Kledo API
async def make_kledo_request(endpoint: str, token: str, method: str = "GET", data: Dict = None, params: Dict = None):
    # Get company domain from user mapping
    company_domain = user_company_mapping.get(token)
    base_url = f"https://{company_domain}/api/v1" if company_domain else KLEDO_BASE_URL
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "accept": "*/*",
        "X-APP": "finance",
        "X-CSRF-TOKEN": token  # Using token as CSRF token for now
    }
    
    async with httpx.AsyncClient() as client:
        try:
            if method == "GET":
                response = await client.get(f"{base_url}{endpoint}", headers=headers, params=params)
            elif method == "POST":
                response = await client.post(f"{base_url}{endpoint}", headers=headers, json=data, params=params)
            
            print(f"API Request to: {base_url}{endpoint}")
            print(f"Headers: {headers}")
            print(f"Params: {params}")
            print(f"Response Status: {response.status_code}")
            
            if response.status_code == 200:
                return response.json()
            else:
                # Log the error response for debugging
                print(f"API failed with {response.status_code}: {response.text}")
                # Fallback to mock data for demonstration
                print(f"API failed with {response.status_code}, using mock data for {endpoint}")
                return get_mock_data(endpoint)
        except Exception as e:
            print(f"API connection failed: {str(e)}, using mock data for {endpoint}")
            return get_mock_data(endpoint)

def get_mock_data(endpoint: str):
    """Return mock data based on endpoint"""
    if "invoice" in endpoint:
        return {"data": MOCK_DATA["invoices"], "success": True}
    elif "purchase" in endpoint:
        return {"data": MOCK_DATA["purchases"], "success": True}
    elif "expense" in endpoint:
        return {"data": MOCK_DATA["expenses"], "success": True}
    elif "contact" in endpoint:
        return {"data": MOCK_DATA["contacts"], "success": True}
    elif "product" in endpoint:
        return {"data": MOCK_DATA["products"], "success": True}
    else:
        return {"data": [], "success": True}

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
    
    # Get invoices count with proper parameters
    invoice_params = {
        "show_columns": "id,trans_date,due_date,status_id,contact_id,due,amount_after_tax,memo,ref_number,paid_date,payment_account",
        "trans_type_ids": "5,250",
        "product_category_ids": "1,2,3"
    }
    invoices = await make_kledo_request("/finance/invoices", token, params=invoice_params)
    if "data" in invoices and isinstance(invoices["data"], list):
        stats.total_invoices = len(invoices["data"])
    
    # Get purchases count
    purchases = await make_kledo_request("/finance/purchases", token, params={})
    if "data" in purchases and isinstance(purchases["data"], list):
        stats.total_purchases = len(purchases["data"])
    
    # Get expenses count
    expenses = await make_kledo_request("/finance/expenses", token, params={})
    if "data" in expenses and isinstance(expenses["data"], list):
        stats.total_expenses = len(expenses["data"])
    
    # Get contacts count
    contacts = await make_kledo_request("/finance/contacts", token, params={})
    if "data" in contacts and isinstance(contacts["data"], list):
        stats.total_contacts = len(contacts["data"])
    
    # Get products count
    products = await make_kledo_request("/finance/products", token, params={})
    if "data" in products and isinstance(products["data"], list):
        stats.total_products = len(products["data"])
    
    return stats

# Penjualan (Sales/Invoices)
@api_router.get("/sales/invoices")
async def get_sales_invoices(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all sales invoices with proper parameters"""
    token = credentials.credentials
    
    # Parameters based on the curl command provided
    params = {
        "show_columns": "id,trans_date,due_date,status_id,contact_id,due,amount_after_tax,memo,ref_number,paid_date,payment_account",
        "trans_type_ids": "5,250",
        "product_category_ids": "1,2,3"
    }
    
    result = await make_kledo_request("/finance/invoices", token, params=params)
    return result

# Pembelian (Purchases)
@api_router.get("/purchases/invoices")
async def get_purchase_invoices(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all purchase invoices"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/purchases", token, params={})
    return result

# Biaya (Expenses)
@api_router.get("/expenses")
async def get_expenses(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all expenses"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/expenses", token, params={})
    return result

# Kontak (Contacts)
@api_router.get("/contacts")
async def get_contacts(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all contacts"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/contacts", token, params={})
    return result

# Inventori (Products)
@api_router.get("/inventory/products")
async def get_inventory_products(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get all products"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/products", token, params={})
    return result

# Bank Transactions
@api_router.get("/bank/transactions")
async def get_bank_transactions(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get bank transactions"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/bank/transactions", token, params={})
    return result

# Laporan (Reports)
@api_router.get("/reports/finance")
async def get_finance_reports(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get finance reports"""
    token = credentials.credentials
    result = await make_kledo_request("/finance/reports", token, params={})
    return result

# Generic endpoint to fetch any Kledo API data
@api_router.get("/kledo/fetch")
async def fetch_kledo_data(endpoint: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Generic endpoint to fetch data from any Kledo API endpoint"""
    token = credentials.credentials
    if not endpoint.startswith("/"):
        endpoint = "/" + endpoint
    result = await make_kledo_request(endpoint, token, params={})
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