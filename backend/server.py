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

# Authentication endpoints
@api_router.post("/kledo/login", response_model=KledoTokenResponse)
async def kledo_login(login_request: KledoLoginRequest):
    """Login using Kledo credentials with improved error handling"""
    result = await auth_manager.login(login_request.email, login_request.password)
    
    if result["success"]:
        return KledoTokenResponse(
            success=True,
            token=result["token"],
            message=result["message"]
        )
    else:
        return KledoTokenResponse(
            success=False,
            message=result["message"]
        )

class CompanySelectionRequest(BaseModel):
    company_id: int
    token: str

@api_router.post("/kledo/select-company")
async def select_company(request: CompanySelectionRequest):
    """Select a company for the session with improved domain mapping"""
    result = await auth_manager.select_company(request.token, request.company_id)
    
    if result["success"]:
        return result
    else:
        raise HTTPException(status_code=400, detail=result["message"])

@api_router.post("/kledo/logout")
async def kledo_logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Logout user and clean session"""
    token = credentials.credentials
    result = await auth_manager.logout(token)
    return result

# Dashboard endpoint
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get dashboard statistics using CRUD manager"""
    token = credentials.credentials
    stats = await crud_manager.get_dashboard_stats(token)
    return DashboardStats(**stats)

# ============ SALES/INVOICES CRUD OPERATIONS ============

@api_router.get("/sales/invoices")
async def get_sales_invoices(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(15, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search term"),
    status: Optional[str] = Query(None, description="Filter by status")
):
    """Get sales invoices with pagination and filtering"""
    token = credentials.credentials
    result = await crud_manager.get_invoices(token, page, per_page, search, status)
    return result

@api_router.get("/sales/invoices/{invoice_id}")
async def get_sales_invoice(
    invoice_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get single sales invoice by ID"""
    token = credentials.credentials
    result = await crud_manager.get_invoice(token, invoice_id)
    return result

@api_router.post("/sales/invoices")
async def create_sales_invoice(
    invoice_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create new sales invoice"""
    token = credentials.credentials
    result = await crud_manager.create_invoice(token, invoice_data)
    return result

@api_router.put("/sales/invoices/{invoice_id}")
async def update_sales_invoice(
    invoice_id: int,
    invoice_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update existing sales invoice"""
    token = credentials.credentials
    result = await crud_manager.update_invoice(token, invoice_id, invoice_data)
    return result

@api_router.delete("/sales/invoices/{invoice_id}")
async def delete_sales_invoice(
    invoice_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Delete sales invoice"""
    token = credentials.credentials
    result = await crud_manager.delete_invoice(token, invoice_id)
    return result

@api_router.post("/sales/invoices/{invoice_id}/payment")
async def pay_sales_invoice(
    invoice_id: int,
    payment_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Record payment for sales invoice"""
    token = credentials.credentials
    result = await crud_manager.pay_invoice(token, invoice_id, payment_data)
    return result

# ============ PURCHASES CRUD OPERATIONS ============

@api_router.get("/purchases/invoices")
async def get_purchase_invoices(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(15, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search term"),
    status: Optional[str] = Query(None, description="Filter by status")
):
    """Get purchase invoices with pagination and filtering"""
    token = credentials.credentials
    result = await crud_manager.get_purchase_invoices(token, page, per_page, search, status)
    return result

@api_router.get("/purchases/invoices/{invoice_id}")
async def get_purchase_invoice(
    invoice_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get single purchase invoice by ID"""
    token = credentials.credentials
    result = await crud_manager.get_purchase_invoice(token, invoice_id)
    return result

@api_router.post("/purchases/invoices")
async def create_purchase_invoice(
    invoice_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create new purchase invoice"""
    token = credentials.credentials
    result = await crud_manager.create_purchase_invoice(token, invoice_data)
    return result

@api_router.put("/purchases/invoices/{invoice_id}")
async def update_purchase_invoice(
    invoice_id: int,
    invoice_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update existing purchase invoice"""
    token = credentials.credentials
    result = await crud_manager.update_purchase_invoice(token, invoice_id, invoice_data)
    return result

@api_router.delete("/purchases/invoices/{invoice_id}")
async def delete_purchase_invoice(
    invoice_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Delete purchase invoice"""
    token = credentials.credentials
    result = await crud_manager.delete_purchase_invoice(token, invoice_id)
    return result

# ============ EXPENSES CRUD OPERATIONS ============

@api_router.get("/expenses")
async def get_expenses(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(15, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search term"),
    category: Optional[str] = Query(None, description="Filter by category")
):
    """Get expenses with pagination and filtering"""
    token = credentials.credentials
    result = await crud_manager.get_expenses(token, page, per_page, search, category)
    return result

@api_router.get("/expenses/{expense_id}")
async def get_expense(
    expense_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get single expense by ID"""
    token = credentials.credentials
    result = await crud_manager.get_expense(token, expense_id)
    return result

@api_router.post("/expenses")
async def create_expense(
    expense_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create new expense"""
    token = credentials.credentials
    result = await crud_manager.create_expense(token, expense_data)
    return result

@api_router.put("/expenses/{expense_id}")
async def update_expense(
    expense_id: int,
    expense_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update existing expense"""
    token = credentials.credentials
    result = await crud_manager.update_expense(token, expense_id, expense_data)
    return result

@api_router.delete("/expenses/{expense_id}")
async def delete_expense(
    expense_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Delete expense"""
    token = credentials.credentials
    result = await crud_manager.delete_expense(token, expense_id)
    return result

# ============ CONTACTS CRUD OPERATIONS ============

@api_router.get("/contacts")
async def get_contacts(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(15, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search term"),
    contact_type: Optional[str] = Query(None, description="Filter by contact type")
):
    """Get contacts with pagination and filtering"""
    token = credentials.credentials
    result = await crud_manager.get_contacts(token, page, per_page, search, contact_type)
    return result

@api_router.get("/contacts/{contact_id}")
async def get_contact(
    contact_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get single contact by ID"""
    token = credentials.credentials
    result = await crud_manager.get_contact(token, contact_id)
    return result

@api_router.post("/contacts")
async def create_contact(
    contact_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create new contact"""
    token = credentials.credentials
    result = await crud_manager.create_contact(token, contact_data)
    return result

@api_router.put("/contacts/{contact_id}")
async def update_contact(
    contact_id: int,
    contact_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update existing contact"""
    token = credentials.credentials
    result = await crud_manager.update_contact(token, contact_id, contact_data)
    return result

@api_router.delete("/contacts/{contact_id}")
async def delete_contact(
    contact_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Delete contact"""
    token = credentials.credentials
    result = await crud_manager.delete_contact(token, contact_id)
    return result

# ============ INVENTORY/PRODUCTS CRUD OPERATIONS ============

@api_router.get("/inventory/products")
async def get_inventory_products(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(15, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search term"),
    category: Optional[str] = Query(None, description="Filter by category")
):
    """Get products with pagination and filtering"""
    token = credentials.credentials
    result = await crud_manager.get_products(token, page, per_page, search, category)
    return result

@api_router.get("/inventory/products/{product_id}")
async def get_inventory_product(
    product_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Get single product by ID"""
    token = credentials.credentials
    result = await crud_manager.get_product(token, product_id)
    return result

@api_router.post("/inventory/products")
async def create_inventory_product(
    product_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Create new product"""
    token = credentials.credentials
    result = await crud_manager.create_product(token, product_data)
    return result

@api_router.put("/inventory/products/{product_id}")
async def update_inventory_product(
    product_id: int,
    product_data: dict,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Update existing product"""
    token = credentials.credentials
    result = await crud_manager.update_product(token, product_id, product_data)
    return result

@api_router.delete("/inventory/products/{product_id}")
async def delete_inventory_product(
    product_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Delete product"""
    token = credentials.credentials
    result = await crud_manager.delete_product(token, product_id)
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