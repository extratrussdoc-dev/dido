"""
Enhanced CRUD Manager for Kledo API
Handles Create, Read, Update, Delete operations based on tunas-mandiri-beton API documentation
"""
import logging
from typing import Dict, List, Any, Optional
from datetime import datetime
from auth_manager import auth_manager

logger = logging.getLogger(__name__)

class KledoCRUDManager:
    
    def __init__(self):
        self.auth = auth_manager
    
    # ============ INVOICE OPERATIONS (SALES) ============
    
    async def get_invoices(self, token: str, page: int = 1, per_page: int = 15, 
                          search: str = None, status: str = None) -> Dict[str, Any]:
        """Get sales invoices with pagination and filtering"""
        params = {
            "page": page,
            "per_page": per_page,
        }
        
        # Add optional filters
        if search:
            params["search"] = search
        if status:
            params["status"] = status
            
        return await self.auth.make_authenticated_request("/finance/invoices", token, "GET", params=params)
    
    async def get_invoice(self, token: str, invoice_id: int) -> Dict[str, Any]:
        """Get single invoice by ID"""
        return await self.auth.make_authenticated_request(f"/finance/invoices/{invoice_id}", token, "GET")
    
    async def create_invoice(self, token: str, invoice_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create new sales invoice"""
        return await self.auth.make_authenticated_request("/finance/invoices", token, "POST", data=invoice_data)
    
    async def update_invoice(self, token: str, invoice_id: int, invoice_data: Dict[str, Any]) -> Dict[str, Any]:
        """Update existing sales invoice"""
        return await self.auth.make_authenticated_request(f"/finance/invoices/{invoice_id}", token, "PUT", data=invoice_data)
    
    async def delete_invoice(self, token: str, invoice_id: int) -> Dict[str, Any]:
        """Delete sales invoice"""
        return await self.auth.make_authenticated_request(f"/finance/invoices/{invoice_id}", token, "DELETE")
    
    # ============ PURCHASE INVOICE OPERATIONS ============
    
    async def get_purchase_invoices(self, token: str, page: int = 1, per_page: int = 15, 
                                   search: str = None, status: str = None) -> Dict[str, Any]:
        """Get purchase invoices with pagination and filtering"""
        params = {
            "page": page,
            "per_page": per_page,
        }
        
        if search:
            params["search"] = search
        if status:
            params["status"] = status
            
        return await self.auth.make_authenticated_request("/finance/purchase-invoices", token, "GET", params=params)
    
    async def get_purchase_invoice(self, token: str, invoice_id: int) -> Dict[str, Any]:
        """Get single purchase invoice by ID"""
        return await self.auth.make_authenticated_request(f"/finance/purchase-invoices/{invoice_id}", token, "GET")
    
    async def create_purchase_invoice(self, token: str, invoice_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create new purchase invoice"""
        return await self.auth.make_authenticated_request("/finance/purchase-invoices", token, "POST", data=invoice_data)
    
    async def update_purchase_invoice(self, token: str, invoice_id: int, invoice_data: Dict[str, Any]) -> Dict[str, Any]:
        """Update existing purchase invoice"""
        return await self.auth.make_authenticated_request(f"/finance/purchase-invoices/{invoice_id}", token, "PUT", data=invoice_data)
    
    async def delete_purchase_invoice(self, token: str, invoice_id: int) -> Dict[str, Any]:
        """Delete purchase invoice"""
        return await self.auth.make_authenticated_request(f"/finance/purchase-invoices/{invoice_id}", token, "DELETE")
    
    # ============ EXPENSE OPERATIONS ============
    
    async def get_expenses(self, token: str, page: int = 1, per_page: int = 15, 
                          search: str = None, category: str = None) -> Dict[str, Any]:
        """Get expenses with pagination and filtering"""
        params = {
            "page": page,
            "per_page": per_page,
        }
        
        if search:
            params["search"] = search
        if category:
            params["category"] = category
            
        return await self.auth.make_authenticated_request("/finance/expenses", token, "GET", params=params)
    
    async def get_expense(self, token: str, expense_id: int) -> Dict[str, Any]:
        """Get single expense by ID"""
        return await self.auth.make_authenticated_request(f"/finance/expenses/{expense_id}", token, "GET")
    
    async def create_expense(self, token: str, expense_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create new expense"""
        return await self.auth.make_authenticated_request("/finance/expenses", token, "POST", data=expense_data)
    
    async def update_expense(self, token: str, expense_id: int, expense_data: Dict[str, Any]) -> Dict[str, Any]:
        """Update existing expense"""
        return await self.auth.make_authenticated_request(f"/finance/expenses/{expense_id}", token, "PUT", data=expense_data)
    
    async def delete_expense(self, token: str, expense_id: int) -> Dict[str, Any]:
        """Delete expense"""
        return await self.auth.make_authenticated_request(f"/finance/expenses/{expense_id}", token, "DELETE")
    
    # ============ CONTACT OPERATIONS ============
    
    async def get_contacts(self, token: str, page: int = 1, per_page: int = 15, 
                          search: str = None, contact_type: str = None) -> Dict[str, Any]:
        """Get contacts with pagination and filtering"""
        params = {
            "page": page,
            "per_page": per_page,
        }
        
        if search:
            params["search"] = search
        if contact_type:
            params["type"] = contact_type
            
        return await self.auth.make_authenticated_request("/finance/contacts", token, "GET", params=params)
    
    async def get_contact(self, token: str, contact_id: int) -> Dict[str, Any]:
        """Get single contact by ID"""
        return await self.auth.make_authenticated_request(f"/finance/contacts/{contact_id}", token, "GET")
    
    async def create_contact(self, token: str, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create new contact"""
        return await self.auth.make_authenticated_request("/finance/contacts", token, "POST", data=contact_data)
    
    async def update_contact(self, token: str, contact_id: int, contact_data: Dict[str, Any]) -> Dict[str, Any]:
        """Update existing contact"""
        return await self.auth.make_authenticated_request(f"/finance/contacts/{contact_id}", token, "PUT", data=contact_data)
    
    async def delete_contact(self, token: str, contact_id: int) -> Dict[str, Any]:
        """Delete contact"""
        return await self.auth.make_authenticated_request(f"/finance/contacts/{contact_id}", token, "DELETE")
    
    # ============ PRODUCT OPERATIONS ============
    
    async def get_products(self, token: str, page: int = 1, per_page: int = 15, 
                          search: str = None, category: str = None) -> Dict[str, Any]:
        """Get products with pagination and filtering"""
        params = {
            "page": page,
            "per_page": per_page,
        }
        
        if search:
            params["search"] = search
        if category:
            params["category"] = category
            
        return await self.auth.make_authenticated_request("/finance/products", token, "GET", params=params)
    
    async def get_product(self, token: str, product_id: int) -> Dict[str, Any]:
        """Get single product by ID"""
        return await self.auth.make_authenticated_request(f"/finance/products/{product_id}", token, "GET")
    
    async def create_product(self, token: str, product_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create new product"""
        return await self.auth.make_authenticated_request("/finance/products", token, "POST", data=product_data)
    
    async def update_product(self, token: str, product_id: int, product_data: Dict[str, Any]) -> Dict[str, Any]:
        """Update existing product"""
        return await self.auth.make_authenticated_request(f"/finance/products/{product_id}", token, "PUT", data=product_data)
    
    async def delete_product(self, token: str, product_id: int) -> Dict[str, Any]:
        """Delete product"""
        return await self.auth.make_authenticated_request(f"/finance/products/{product_id}", token, "DELETE")
    
    # ============ DASHBOARD OPERATIONS ============
    
    async def get_dashboard_stats(self, token: str) -> Dict[str, Any]:
        """Get dashboard statistics with improved error handling"""
        stats = {
            "total_invoices": 0,
            "total_purchases": 0,
            "total_expenses": 0,
            "total_contacts": 0,
            "total_products": 0,
        }
        
        try:
            # Get data from different endpoints with minimal page size for count
            endpoints_data = {}
            
            # Try to get invoices count
            try:
                invoices_result = await self.get_invoices(token, per_page=1)
                if invoices_result.get("success") != False:
                    if "total" in invoices_result:
                        stats["total_invoices"] = invoices_result["total"]
                    elif "data" in invoices_result and isinstance(invoices_result["data"], list):
                        # If no total field, use current data length as approximation
                        stats["total_invoices"] = len(invoices_result["data"])
            except Exception as e:
                logger.warning(f"Failed to get invoices count: {str(e)}")
            
            # Try to get purchases count
            try:
                purchases_result = await self.get_purchase_invoices(token, per_page=1)
                if purchases_result.get("success") != False:
                    if "total" in purchases_result:
                        stats["total_purchases"] = purchases_result["total"]
                    elif "data" in purchases_result and isinstance(purchases_result["data"], list):
                        stats["total_purchases"] = len(purchases_result["data"])
            except Exception as e:
                logger.warning(f"Failed to get purchases count: {str(e)}")
            
            # Try to get expenses count
            try:
                expenses_result = await self.get_expenses(token, per_page=1)
                if expenses_result.get("success") != False:
                    if "total" in expenses_result:
                        stats["total_expenses"] = expenses_result["total"]
                    elif "data" in expenses_result and isinstance(expenses_result["data"], list):
                        stats["total_expenses"] = len(expenses_result["data"])
            except Exception as e:
                logger.warning(f"Failed to get expenses count: {str(e)}")
            
            # Try to get contacts count
            try:
                contacts_result = await self.get_contacts(token, per_page=1)
                if contacts_result.get("success") != False:
                    if "total" in contacts_result:
                        stats["total_contacts"] = contacts_result["total"]
                    elif "data" in contacts_result and isinstance(contacts_result["data"], list):
                        stats["total_contacts"] = len(contacts_result["data"])
            except Exception as e:
                logger.warning(f"Failed to get contacts count: {str(e)}")
            
            # Try to get products count
            try:
                products_result = await self.get_products(token, per_page=1)
                if products_result.get("success") != False:
                    if "total" in products_result:
                        stats["total_products"] = products_result["total"]
                    elif "data" in products_result and isinstance(products_result["data"], list):
                        stats["total_products"] = len(products_result["data"])
            except Exception as e:
                logger.warning(f"Failed to get products count: {str(e)}")
            
            logger.info(f"Dashboard stats calculated: {stats}")
            return stats
            
        except Exception as e:
            logger.error(f"Dashboard stats error: {str(e)}")
            return stats  # Return empty stats on error
    
    # ============ ACCOUNT OPERATIONS ============
    
    async def get_accounts(self, token: str, page: int = 1, per_page: int = 15, 
                          search: str = None) -> Dict[str, Any]:
        """Get finance accounts"""
        params = {
            "page": page,
            "per_page": per_page,
        }
        
        if search:
            params["search"] = search
            
        return await self.auth.make_authenticated_request("/finance/accounts", token, "GET", params=params)
    
    # ============ BANK OPERATIONS ============
    
    async def get_bank_transactions(self, token: str, page: int = 1, per_page: int = 15) -> Dict[str, Any]:
        """Get bank transactions"""
        params = {
            "page": page,
            "per_page": per_page,
        }
        
        return await self.auth.make_authenticated_request("/finance/bank-transactions", token, "GET", params=params)

# Global instance
crud_manager = KledoCRUDManager()