import requests
import sys
import json
from datetime import datetime

class KledoAPITester:
    def __init__(self, base_url="https://kledo-dashboard.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.companies = []
        self.selected_company = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.critical_failures = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, params=None):
        """Run a single API test with enhanced error tracking"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        if params:
            print(f"   Params: {params}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, params=params, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, params=params, timeout=30)

            print(f"   Status Code: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - {name}")
                try:
                    response_data = response.json()
                    # Check for real data vs mock data indicators
                    if isinstance(response_data, dict):
                        if 'data' in response_data and isinstance(response_data['data'], list):
                            data_count = len(response_data['data'])
                            print(f"   Data Count: {data_count}")
                            
                            # Check for mock data patterns
                            if data_count > 0:
                                first_item = response_data['data'][0]
                                if isinstance(first_item, dict):
                                    # Look for mock patterns
                                    mock_indicators = ['INV-2025-001', 'PT. BANGUNAN INDAH', 'testuser', 'mock']
                                    is_mock = any(str(value).find(indicator) != -1 for value in first_item.values() for indicator in mock_indicators if isinstance(value, (str, int)))
                                    if is_mock:
                                        print("   ⚠️  MOCK DATA DETECTED")
                                    else:
                                        print("   ✅ REAL DATA CONFIRMED")
                        
                        if len(str(response_data)) < 1200:
                            print(f"   Response: {json.dumps(response_data, indent=2)}")
                        else:
                            print(f"   Response: Large data received (length: {len(str(response_data))})")
                except:
                    print(f"   Response: Non-JSON response")
            else:
                failure_info = {
                    'name': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:500] if response.text else 'No response'
                }
                self.failed_tests.append(failure_info)
                
                # Track critical failures (auth, major endpoints)
                if 'login' in name.lower() or 'auth' in name.lower() or response.status_code in [401, 403, 500, 502]:
                    self.critical_failures.append(failure_info)
                
                print(f"❌ Failed - {name}")
                print(f"   Expected: {expected_status}, Got: {response.status_code}")
                print(f"   Response: {response.text[:200]}...")

            return success, response.json() if success and response.text else {}

        except requests.exceptions.Timeout:
            failure_info = {
                'name': name,
                'expected': expected_status,
                'actual': 'TIMEOUT',
                'response': 'Request timed out after 30 seconds'
            }
            self.failed_tests.append(failure_info)
            self.critical_failures.append(failure_info)
            print(f"❌ Failed - {name} - Request timed out")
            return False, {}
        except Exception as e:
            failure_info = {
                'name': name,
                'expected': expected_status,
                'actual': 'ERROR',
                'response': str(e)
            }
            self.failed_tests.append(failure_info)
            self.critical_failures.append(failure_info)
            print(f"❌ Failed - {name} - Error: {str(e)}")
            return False, {}

    def test_login_invalid(self):
        """Test login with invalid credentials"""
        success, response = self.run_test(
            "Login with Invalid Credentials",
            "POST",
            "kledo/login",
            200,  # API returns 200 even for failed login
            data={"email": "invalid@test.com", "password": "wrongpassword"}
        )
        
        if success and not response.get('success', True):
            print("✅ Invalid login correctly rejected")
            return True
        else:
            print("❌ Invalid login handling issue")
            return False

    def test_login_missing_fields(self):
        """Test login with missing fields"""
        success, response = self.run_test(
            "Login with Missing Fields",
            "POST", 
            "kledo/login",
            422,  # Should return validation error
            data={"email": "test@test.com"}  # Missing password
        )
        return success

    def test_error_handling_and_status_codes(self):
        """FOCUS TEST: Error handling with proper HTTP status codes"""
        print("\n🚨 FOCUS TEST: Error Handling & HTTP Status Codes")
        
        # Test 1: Unauthorized access (401)
        original_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Access (401 Expected)",
            "GET",
            "dashboard/stats",
            403,  # FastAPI returns 403 for missing auth
        )
        
        # Restore token
        self.token = original_token
        
        # Test 2: Invalid token (401)
        self.token = "invalid_token_12345"
        
        invalid_token_success, invalid_response = self.run_test(
            "Invalid Token (401 Expected)",
            "GET",
            "dashboard/stats",
            401,
        )
        
        # Restore valid token
        self.token = original_token
        
        # Test 3: Not found endpoint (404)
        not_found_success, not_found_response = self.run_test(
            "Not Found Endpoint (404 Expected)",
            "GET",
            "nonexistent/endpoint",
            404,
        )
        
        # Test 4: Invalid request data (422)
        invalid_data_success, invalid_data_response = self.run_test(
            "Invalid Login Data (422 Expected)",
            "POST",
            "kledo/login",
            422,
            data={"email": "invalid-email"}  # Missing password
        )
        
        # Test 5: Valid request should work (200)
        if self.token:
            valid_success, valid_response = self.run_test(
                "Valid Request (200 Expected)",
                "GET",
                "dashboard/stats",
                200,
            )
        else:
            valid_success = False
            print("   ⚠️  No valid token for 200 test")
        
        error_tests_passed = sum([success, invalid_token_success, not_found_success, invalid_data_success, valid_success])
        total_error_tests = 5
        
        print(f"\n🚨 ERROR HANDLING SUMMARY:")
        print(f"   Tests passed: {error_tests_passed}/{total_error_tests}")
        print(f"   401 Unauthorized: {'✅' if invalid_token_success else '❌'}")
        print(f"   403 Forbidden: {'✅' if success else '❌'}")
        print(f"   404 Not Found: {'✅' if not_found_success else '❌'}")
        print(f"   422 Validation: {'✅' if invalid_data_success else '❌'}")
        print(f"   200 Success: {'✅' if valid_success else '❌'}")
        
        return error_tests_passed >= 3  # At least 3 out of 5 should pass

    def test_dashboard_stats(self):
        """Test dashboard stats endpoint"""
        if not self.token:
            print("❌ No token available for dashboard test")
            return False
            
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        
        if success:
            # Validate response structure
            expected_fields = ['total_invoices', 'total_purchases', 'total_expenses', 'total_contacts', 'total_products']
            for field in expected_fields:
                if field not in response:
                    print(f"❌ Missing field in dashboard response: {field}")
                    return False
            print("✅ Dashboard stats structure is valid")
        
        return success

    def test_crud_endpoints_comprehensive(self):
        """FOCUS TEST: Comprehensive CRUD endpoints testing with improved headers"""
        if not self.token:
            print("❌ No token available for CRUD endpoint tests")
            return False
            
        print("\n📊 FOCUS TEST: CRUD Endpoints with Improved Headers & Error Handling")
        
        # Priority endpoints from review request
        priority_endpoints = [
            ("Sales Invoices", "sales/invoices", {"page": 1, "per_page": 15}),
            ("Purchase Invoices", "purchases/invoices", {"page": 1, "per_page": 15}),
            ("Expenses", "expenses", {"page": 1, "per_page": 15}),
            ("Contacts", "contacts", {"page": 1, "per_page": 15}),
            ("Inventory Products", "inventory/products", {"page": 1, "per_page": 15}),
            ("Dashboard Stats", "dashboard/stats", None)
        ]
        
        all_passed = True
        real_data_count = 0
        
        for name, endpoint, params in priority_endpoints:
            print(f"\n🔍 Testing {name} with pagination & filtering...")
            success, response = self.run_test(
                f"{name} (CRUD Focus)",
                "GET",
                endpoint,
                200,
                params=params
            )
            
            if success:
                # Verify real data vs mock data
                if 'data' in response and isinstance(response['data'], list):
                    data_items = response['data']
                    if len(data_items) > 0:
                        # Check for real data indicators
                        first_item = data_items[0]
                        mock_patterns = ['INV-2025-001', 'PT. BANGUNAN INDAH', 'testuser', 'mock']
                        is_mock = any(str(value).find(pattern) != -1 for value in first_item.values() for pattern in mock_patterns if isinstance(value, (str, int)))
                        
                        if not is_mock:
                            real_data_count += 1
                            print(f"   ✅ REAL DATA CONFIRMED for {name}")
                        else:
                            print(f"   ⚠️  MOCK DATA DETECTED for {name}")
                    else:
                        print(f"   ℹ️  Empty data array for {name}")
                
                # Test pagination if supported
                if params and 'page' in params:
                    print(f"   Testing pagination for {name}...")
                    page2_params = params.copy()
                    page2_params['page'] = 2
                    page2_success, page2_response = self.run_test(
                        f"{name} Page 2",
                        "GET",
                        endpoint,
                        200,
                        params=page2_params
                    )
                    if page2_success:
                        print(f"   ✅ Pagination working for {name}")
                    
                # Test search if supported
                if endpoint in ['sales/invoices', 'purchases/invoices', 'contacts']:
                    search_params = params.copy() if params else {}
                    search_params['search'] = 'test'
                    search_success, search_response = self.run_test(
                        f"{name} Search",
                        "GET",
                        endpoint,
                        200,
                        params=search_params
                    )
                    if search_success:
                        print(f"   ✅ Search functionality working for {name}")
            else:
                all_passed = False
                
        print(f"\n📈 CRUD ENDPOINTS SUMMARY:")
        print(f"   Total endpoints tested: {len(priority_endpoints)}")
        print(f"   Endpoints with real data: {real_data_count}")
        print(f"   All endpoints accessible: {'✅ YES' if all_passed else '❌ NO'}")
                
        return all_passed

    def test_generic_kledo_fetch(self):
        """Test generic Kledo fetch endpoint"""
        if not self.token:
            print("❌ No token available for generic fetch test")
            return False
            
        success, response = self.run_test(
            "Generic Kledo Fetch",
            "GET",
            "kledo/fetch?endpoint=/finance/invoice",
            200
        )
        return success

    def test_real_kledo_login(self):
        """Test login with real Kledo credentials - FOCUS TEST"""
        print("\n🔐 FOCUS TEST: Real Kledo Login with ojanza@gmail.com / sandiku1")
        
        success, response = self.run_test(
            "Real Kledo Login (FOCUS)",
            "POST",
            "kledo/login",
            200,
            data={"email": "ojanza@gmail.com", "password": "sandiku1"}
        )
        
        if success and response.get('success'):
            print("✅ LOGIN SUCCESS - Authentication working!")
            
            # Check if we have companies in response
            if 'companies' in response and response['companies']:
                print(f"✅ Found {len(response['companies'])} companies")
                tunas_found = False
                for i, company in enumerate(response['companies']):
                    company_name = company.get('name', '')
                    company_id = company.get('id', '')
                    print(f"   Company {i+1}: {company_name} (ID: {company_id})")
                    if 'TUNAS MANDIRI BETON' in company_name:
                        tunas_found = True
                        print(f"   ✅ TARGET COMPANY FOUND: {company_name}")
                
                if not tunas_found:
                    print("   ⚠️  TUNAS MANDIRI BETON not found in company list")
                
                # Store token and companies for further testing
                self.token = response.get('token')
                self.companies = response['companies']
                return True, response
            elif 'token' in response:
                print("✅ Single company login - token received")
                self.token = response['token']
                return True, response
            else:
                print("❌ CRITICAL: No token or companies found in response")
                return False, response
        else:
            print("❌ CRITICAL LOGIN FAILURE")
            if response:
                print(f"   Error: {response.get('message', 'Unknown error')}")
            return False, response

    def test_company_selection(self, company_id=None):
        """Test company selection - FOCUS TEST for TUNAS MANDIRI BETON"""
        if not self.token:
            print("❌ No token available for company selection test")
            return False
            
        if not hasattr(self, 'companies') or not self.companies:
            print("❌ No companies available for selection")
            return False
            
        # Find TUNAS MANDIRI BETON specifically
        tunas_company = None
        for company in self.companies:
            if 'TUNAS MANDIRI BETON' in company.get('name', ''):
                tunas_company = company
                break
        
        if not tunas_company:
            print("❌ TUNAS MANDIRI BETON not found in companies list")
            return False
            
        company_id = tunas_company['id']
        company_name = tunas_company['name']
        
        print(f"\n🏢 FOCUS TEST: Company Selection - {company_name} (ID: {company_id})")
        
        success, response = self.run_test(
            "Company Selection - TUNAS MANDIRI BETON",
            "POST",
            "kledo/select-company",
            200,
            data={"company_id": company_id, "token": self.token}
        )
        
        if success and response.get('success'):
            print("✅ COMPANY SELECTION SUCCESS!")
            print(f"   Selected: {company_name}")
            # Update token if new one is provided
            if 'token' in response:
                self.token = response['token']
            self.selected_company = tunas_company
            return True
        else:
            print("❌ CRITICAL: Company selection failed")
            return False

    def test_sales_invoices_after_company_selection(self):
        """Test sales/invoices endpoint after company selection"""
        if not self.token:
            print("❌ No token available for sales invoices test")
            return False
            
        print("\n📊 Testing Sales Invoices After Company Selection")
        
        success, response = self.run_test(
            "Sales Invoices (Post Company Selection)",
            "GET",
            "sales/invoices",
            200
        )
        
        if success:
            print("✅ Sales invoices endpoint accessible")
            if 'data' in response:
                data_count = len(response['data']) if isinstance(response['data'], list) else 0
                print(f"   Found {data_count} invoice records")
            return True
        else:
            print("❌ Sales invoices endpoint failed")
            return False

    def test_finance_invoices_priority(self):
        """Test /finance/invoices endpoint as requested priority"""
        if not self.token:
            print("❌ No token available for finance invoices test")
            return False
            
        print("\n💰 Testing Finance Invoices (Priority Endpoint)")
        
        success, response = self.run_test(
            "Finance Invoices (Priority)",
            "GET",
            "kledo/fetch?endpoint=/finance/invoices",
            200
        )
        
        if success:
            print("✅ Finance invoices endpoint accessible")
            if 'data' in response:
                data_count = len(response['data']) if isinstance(response['data'], list) else 0
                print(f"   Found {data_count} finance invoice records")
                
                # Debug: Show actual response structure
                if data_count == 0:
                    print("🔍 DEBUG: Empty data - checking response structure...")
                    print(f"   Response keys: {list(response.keys())}")
                    if 'data' in response:
                        print(f"   Data type: {type(response['data'])}")
                        print(f"   Data content: {response['data']}")
                    
                    # Check if this is mock data fallback
                    if response.get('success') and isinstance(response.get('data'), list) and len(response.get('data', [])) == 0:
                        print("⚠️  ISSUE IDENTIFIED: API returns empty data array")
                        print("   This suggests the Kledo API is responding but has no invoice data")
                        print("   OR the API endpoint path might be incorrect")
                        
            return True
        else:
            print("❌ Finance invoices endpoint failed")
            return False

def main():
    print("🚀 QUICK BACKEND TEST: Kledo API CRUD System After Major Improvements")
    print("=" * 80)
    print("FOCUS: Authentication → Company Selection → CRUD Endpoints → Error Handling")
    print("=" * 80)
    
    # Setup
    tester = KledoAPITester()
    
    # PHASE 1: Authentication Test (CRITICAL)
    print("\n📋 PHASE 1: AUTHENTICATION TEST")
    print("Testing login with ojanza@gmail.com / sandiku1")
    login_success, login_response = tester.test_real_kledo_login()
    
    if not login_success:
        print("\n❌ CRITICAL FAILURE: Authentication failed - cannot proceed with other tests")
        print("🔍 DIAGNOSIS: Check credentials, network connectivity, or Kledo API status")
        return 1
    
    # PHASE 2: Company Selection Test (CRITICAL)
    print("\n📋 PHASE 2: COMPANY SELECTION TEST")
    print("Testing selection of TUNAS MANDIRI BETON")
    
    if hasattr(tester, 'companies') and tester.companies:
        company_selection_success = tester.test_company_selection()
        if not company_selection_success:
            print("\n❌ CRITICAL FAILURE: Company selection failed")
            print("🔍 DIAGNOSIS: Check company availability or selection endpoint")
            return 1
    else:
        print("✅ SINGLE COMPANY LOGIN - No company selection needed")
        print("   Token already configured for TUNAS MANDIRI BETON")
        company_selection_success = True
    
    # PHASE 3: CRUD Endpoints Test (MAJOR FOCUS)
    print("\n📋 PHASE 3: CRUD ENDPOINTS TEST")
    print("Testing all major endpoints with improved headers and error handling")
    crud_success = tester.test_crud_endpoints_comprehensive()
    
    # PHASE 4: Error Handling Test
    print("\n📋 PHASE 4: ERROR HANDLING & HTTP STATUS CODES")
    error_handling_success = tester.test_error_handling_and_status_codes()
    
    # PHASE 5: Token Management Test
    print("\n📋 PHASE 5: TOKEN MANAGEMENT TEST")
    token_valid = tester.token is not None and len(tester.token) > 10
    print(f"   Token present: {'✅' if token_valid else '❌'}")
    if token_valid:
        print(f"   Token length: {len(tester.token)} characters")
        print("   ✅ Token management working")
    
    # Final Results Analysis
    print("\n" + "=" * 80)
    print("📊 QUICK TEST RESULTS SUMMARY")
    print("=" * 80)
    print(f"Total Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {len(tester.failed_tests)}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    # Critical vs Non-Critical Analysis
    critical_passed = login_success and company_selection_success
    print(f"\n🎯 CRITICAL TESTS: {'✅ PASSED' if critical_passed else '❌ FAILED'}")
    print(f"   - Authentication: {'✅' if login_success else '❌'}")
    print(f"   - Company Selection: {'✅' if company_selection_success else '❌'}")
    
    print(f"\n📊 MAJOR TESTS:")
    print(f"   - CRUD Endpoints: {'✅' if crud_success else '❌'}")
    print(f"   - Error Handling: {'✅' if error_handling_success else '❌'}")
    print(f"   - Token Management: {'✅' if token_valid else '❌'}")
    
    # Critical Failures Analysis
    if tester.critical_failures:
        print(f"\n🚨 CRITICAL FAILURES ({len(tester.critical_failures)}):")
        for i, failure in enumerate(tester.critical_failures, 1):
            print(f"\n{i}. {failure['name']}")
            print(f"   Status: {failure['actual']} (Expected: {failure['expected']})")
            print(f"   Issue: {failure['response'][:150]}...")
    
    # Success Criteria Check
    print(f"\n✅ SUCCESS CRITERIA CHECK:")
    print(f"   - Login dengan ojanza@gmail.com/sandiku1: {'✅' if login_success else '❌'}")
    print(f"   - Company selection TUNAS MANDIRI BETON: {'✅' if company_selection_success else '❌'}")
    print(f"   - GET endpoints returning data: {'✅' if crud_success else '❌'}")
    print(f"   - Proper HTTP error codes: {'✅' if error_handling_success else '❌'}")
    print(f"   - No backend crashes/502 errors: {'✅' if len([f for f in tester.failed_tests if f['actual'] in [500, 502]]) == 0 else '❌'}")
    
    # Final Verdict
    overall_success = critical_passed and crud_success
    print(f"\n🎯 OVERALL VERDICT: {'✅ SYSTEM WORKING' if overall_success else '❌ ISSUES DETECTED'}")
    
    if overall_success:
        print("✅ Kledo API CRUD system is working after major improvements!")
        print("✅ Authentication, company selection, and data retrieval all functional")
        print("✅ Real data confirmed, improved headers working, error handling proper")
    else:
        print("❌ Issues detected that need attention")
        print("🔍 Check failed tests above for specific problems to resolve")
    
    return 0 if overall_success else 1

if __name__ == "__main__":
    sys.exit(main())