import requests
import sys
import json
from datetime import datetime

class VeggieHandlerAPITester:
    def __init__(self, base_url="https://veggie-handler.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_ids = {
            'suppliers': [],
            'customers': [],
            'stock_lots': [],
            'invoices': [],
            'transactions': [],
            'salaries': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=True):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_login(self):
        """Test login with admin credentials"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"identifier": "admin", "password": "admin123"},
            auth_required=False
        )
        if success and 'token' in response:
            self.token = response['token']
            self.user_data = response['user']
            print(f"   User: {self.user_data}")
            return True
        return False

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n" + "="*50)
        print("TESTING DASHBOARD")
        print("="*50)
        
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )
        if success:
            print(f"   Stats: {response}")
        return success

    def test_suppliers(self):
        """Test supplier management"""
        print("\n" + "="*50)
        print("TESTING SUPPLIERS")
        print("="*50)
        
        # Create supplier
        supplier_data = {
            "name": "Test Supplier",
            "phone": "9876543210",
            "address": "Test Address"
        }
        success, response = self.run_test(
            "Create Supplier",
            "POST",
            "suppliers",
            200,
            data=supplier_data
        )
        if success and 'id' in response:
            self.created_ids['suppliers'].append(response['id'])
            print(f"   Created supplier ID: {response['id']}")

        # Get suppliers
        success, response = self.run_test(
            "Get Suppliers",
            "GET",
            "suppliers",
            200
        )
        return success

    def test_customers(self):
        """Test customer management"""
        print("\n" + "="*50)
        print("TESTING CUSTOMERS")
        print("="*50)
        
        # Create customer
        customer_data = {
            "name": "Test Customer",
            "phone": "9876543211",
            "address": "Customer Address"
        }
        success, response = self.run_test(
            "Create Customer",
            "POST",
            "customers",
            200,
            data=customer_data
        )
        if success and 'id' in response:
            self.created_ids['customers'].append(response['id'])
            print(f"   Created customer ID: {response['id']}")

        # Get customers
        success, response = self.run_test(
            "Get Customers",
            "GET",
            "customers",
            200
        )
        return success

    def test_stock_management(self):
        """Test stock management"""
        print("\n" + "="*50)
        print("TESTING STOCK MANAGEMENT")
        print("="*50)
        
        if not self.created_ids['suppliers']:
            print("❌ No suppliers available for stock test")
            return False

        # Create stock lot
        stock_data = {
            "supplier_id": self.created_ids['suppliers'][0],
            "item_name": "Test Tomatoes",
            "quantity_received": 100.0,
            "supplier_rate": 20.0,
            "selling_rate": 25.0,
            "commission_per_unit": 2.0
        }
        success, response = self.run_test(
            "Create Stock Lot",
            "POST",
            "stock",
            200,
            data=stock_data
        )
        if success and 'id' in response:
            self.created_ids['stock_lots'].append(response['id'])
            print(f"   Created stock lot ID: {response['id']}")

        # Get stock
        success, response = self.run_test(
            "Get Stock",
            "GET",
            "stock",
            200
        )
        return success

    def test_billing(self):
        """Test billing and invoice creation"""
        print("\n" + "="*50)
        print("TESTING BILLING")
        print("="*50)
        
        if not self.created_ids['customers'] or not self.created_ids['stock_lots']:
            print("❌ No customers or stock available for billing test")
            return False

        # Create invoice
        invoice_data = {
            "customer_id": self.created_ids['customers'][0],
            "items": [{
                "stock_lot_id": self.created_ids['stock_lots'][0],
                "item_name": "Test Tomatoes",
                "quantity": 10.0,
                "rate": 25.0,
                "amount": 250.0
            }],
            "paid_amount": 200.0,
            "payment_mode": "Cash"
        }
        success, response = self.run_test(
            "Create Invoice",
            "POST",
            "invoices",
            200,
            data=invoice_data
        )
        if success and 'id' in response:
            self.created_ids['invoices'].append(response['id'])
            print(f"   Created invoice ID: {response['id']}")

        # Get invoices
        success, response = self.run_test(
            "Get Invoices",
            "GET",
            "invoices",
            200
        )
        return success

    def test_transactions(self):
        """Test transaction management"""
        print("\n" + "="*50)
        print("TESTING TRANSACTIONS")
        print("="*50)
        
        # Create transaction
        transaction_data = {
            "type": "Income",
            "category": "Customer Payment",
            "amount": 1000.0,
            "payment_mode": "UPI",
            "description": "Test payment from customer"
        }
        success, response = self.run_test(
            "Create Transaction",
            "POST",
            "transactions",
            200,
            data=transaction_data
        )
        if success and 'id' in response:
            self.created_ids['transactions'].append(response['id'])
            print(f"   Created transaction ID: {response['id']}")

        # Get transactions
        success, response = self.run_test(
            "Get Transactions",
            "GET",
            "transactions",
            200
        )
        return success

    def test_salaries(self):
        """Test salary management"""
        print("\n" + "="*50)
        print("TESTING SALARIES")
        print("="*50)
        
        # Create salary (only Owner can do this)
        if self.user_data and self.user_data.get('role') == 'Owner':
            salary_data = {
                "user_id": self.user_data['id'],
                "amount": 50000.0,
                "month": "2025-01"
            }
            success, response = self.run_test(
                "Create Salary",
                "POST",
                "salaries",
                200,
                data=salary_data
            )
            if success and 'id' in response:
                self.created_ids['salaries'].append(response['id'])
                print(f"   Created salary ID: {response['id']}")
                
                # Test salary approval
                success, response = self.run_test(
                    "Approve Salary",
                    "PATCH",
                    f"salaries/{response['id']}/approve",
                    200
                )

        # Get salaries
        success, response = self.run_test(
            "Get Salaries",
            "GET",
            "salaries",
            200
        )
        return success

    def test_reports(self):
        """Test reports"""
        print("\n" + "="*50)
        print("TESTING REPORTS")
        print("="*50)
        
        # Profit report
        success1, response = self.run_test(
            "Profit Report",
            "GET",
            "reports/profit",
            200
        )
        if success1:
            print(f"   Profit data: {response}")

        # Dues report
        success2, response = self.run_test(
            "Dues Report",
            "GET",
            "reports/dues",
            200
        )

        # Stock report
        success3, response = self.run_test(
            "Stock Report",
            "GET",
            "reports/stock",
            200
        )

        return success1 and success2 and success3

    def test_notifications(self):
        """Test notifications"""
        print("\n" + "="*50)
        print("TESTING NOTIFICATIONS")
        print("="*50)
        
        success, response = self.run_test(
            "Get Notifications",
            "GET",
            "notifications",
            200
        )
        if success:
            print(f"   Found {len(response)} notifications")
        return success

def main():
    print("🚀 Starting Veggie Handler API Tests")
    print("="*60)
    
    tester = VeggieHandlerAPITester()
    
    # Test sequence
    tests = [
        ("Authentication", tester.test_login),
        ("Dashboard", tester.test_dashboard_stats),
        ("Suppliers", tester.test_suppliers),
        ("Customers", tester.test_customers),
        ("Stock Management", tester.test_stock_management),
        ("Billing", tester.test_billing),
        ("Transactions", tester.test_transactions),
        ("Salaries", tester.test_salaries),
        ("Reports", tester.test_reports),
        ("Notifications", tester.test_notifications)
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print final results
    print("\n" + "="*60)
    print("📊 FINAL TEST RESULTS")
    print("="*60)
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed test categories: {', '.join(failed_tests)}")
    else:
        print("\n✅ All test categories passed!")
    
    print(f"\nCreated test data:")
    for category, ids in tester.created_ids.items():
        if ids:
            print(f"  {category}: {len(ids)} items")
    
    return 0 if not failed_tests else 1

if __name__ == "__main__":
    sys.exit(main())