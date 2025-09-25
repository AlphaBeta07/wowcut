import requests
import sys
import json
from datetime import datetime, timedelta

class WowCutAPITester:
    def __init__(self, base_url="https://haircut-scheduler-28.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.sample_barber_id = None
        self.sample_slot_id = None
        self.sample_appointment_id = None

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASSED" if success else "❌ FAILED"
        print(f"{status} - {name}")
        if details:
            print(f"   Details: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, params=params)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, params=params)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected: {expected_status})"
                if response.text:
                    details += f" Response: {response.text[:200]}"
            
            self.log_test(name, success, details)
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test API health"""
        return self.run_test("Health Check", "GET", "health", 200)

    def test_sample_data_creation(self):
        """Test sample data creation"""
        return self.run_test("Sample Data Creation", "POST", "sample-data", 200)

    def test_get_nearby_barbers(self):
        """Test getting nearby barbers"""
        success, response = self.run_test("Get Nearby Barbers", "GET", "barbers/nearby", 200)
        if success and response:
            if len(response) > 0:
                self.sample_barber_id = response[0].get('id')
                self.log_test("Sample Barber ID Retrieved", True, f"Barber ID: {self.sample_barber_id}")
            else:
                self.log_test("Sample Barber ID Retrieved", False, "No barbers found")
        return success, response

    def test_barber_slots(self):
        """Test getting barber slots"""
        if not self.sample_barber_id:
            self.log_test("Get Barber Slots", False, "No sample barber ID available")
            return False, {}
        
        success, response = self.run_test(
            "Get Barber Slots", 
            "GET", 
            f"barbers/{self.sample_barber_id}/slots", 
            200
        )
        
        if success and response:
            available_slots = [slot for slot in response if slot.get('is_available', False)]
            if available_slots:
                self.sample_slot_id = available_slots[0].get('id')
                self.log_test("Sample Slot ID Retrieved", True, f"Slot ID: {self.sample_slot_id}")
            else:
                self.log_test("Sample Slot ID Retrieved", False, "No available slots found")
        
        return success, response

    def test_customer_login(self):
        """Test customer login"""
        customer_data = {
            "mobile_number": "9999999999",
            "name": "Test Customer"
        }
        return self.run_test("Customer Login", "POST", "auth/customer/login", 200, customer_data)

    def test_barber_login(self):
        """Test barber login"""
        return self.run_test(
            "Barber Login", 
            "POST", 
            "auth/barber/login", 
            200, 
            params={"mobile_number": "9876543210"}
        )

    def test_appointment_booking(self):
        """Test appointment booking - CRITICAL TEST"""
        if not self.sample_barber_id or not self.sample_slot_id:
            self.log_test("Appointment Booking", False, "Missing barber ID or slot ID")
            return False, {}

        appointment_data = {
            "barber_id": self.sample_barber_id,
            "customer_name": "Test Customer",
            "customer_mobile": "9999999999",
            "slot_id": self.sample_slot_id,
            "service_type": "Haircut"
        }

        success, response = self.run_test("Appointment Booking", "POST", "appointments", 200, appointment_data)
        
        if success and response:
            self.sample_appointment_id = response.get('id')
            self.log_test("Appointment ID Retrieved", True, f"Appointment ID: {self.sample_appointment_id}")
        
        return success, response

    def test_slot_availability_after_booking(self):
        """Test if slot availability is updated after booking - CRITICAL TEST"""
        if not self.sample_barber_id or not self.sample_slot_id:
            self.log_test("Slot Availability After Booking", False, "Missing barber ID or slot ID")
            return False, {}

        success, response = self.run_test(
            "Check Slot Availability After Booking", 
            "GET", 
            f"barbers/{self.sample_barber_id}/slots", 
            200
        )
        
        if success and response:
            booked_slot = next((slot for slot in response if slot['id'] == self.sample_slot_id), None)
            if booked_slot:
                is_available = booked_slot.get('is_available', True)
                if not is_available:
                    self.log_test("Slot Marked as Unavailable", True, "Slot correctly marked as unavailable")
                else:
                    self.log_test("Slot Marked as Unavailable", False, "CRITICAL BUG: Slot still shows as available after booking")
            else:
                self.log_test("Slot Marked as Unavailable", False, "Slot not found")
        
        return success, response

    def test_barber_appointments(self):
        """Test if barber can see the appointment - CRITICAL TEST"""
        if not self.sample_barber_id:
            self.log_test("Barber Appointments View", False, "Missing barber ID")
            return False, {}

        success, response = self.run_test(
            "Get Barber Appointments", 
            "GET", 
            f"appointments/barber/{self.sample_barber_id}", 
            200
        )
        
        if success and response:
            if len(response) > 0:
                appointment_found = any(apt.get('id') == self.sample_appointment_id for apt in response)
                if appointment_found:
                    self.log_test("Appointment Visible to Barber", True, "Appointment correctly appears in barber dashboard")
                else:
                    self.log_test("Appointment Visible to Barber", False, "CRITICAL BUG: Appointment not visible to barber")
            else:
                self.log_test("Appointment Visible to Barber", False, "CRITICAL BUG: No appointments found for barber")
        
        return success, response

    def test_customer_appointments(self):
        """Test if customer can see their appointment"""
        success, response = self.run_test(
            "Get Customer Appointments", 
            "GET", 
            "appointments/customer/9999999999", 
            200
        )
        
        if success and response:
            if len(response) > 0:
                appointment_found = any(apt.get('id') == self.sample_appointment_id for apt in response)
                if appointment_found:
                    self.log_test("Appointment Visible to Customer", True, "Appointment correctly appears in customer dashboard")
                else:
                    self.log_test("Appointment Visible to Customer", False, "Appointment not visible to customer")
            else:
                self.log_test("Appointment Visible to Customer", False, "No appointments found for customer")
        
        return success, response

    def test_appointment_cancellation(self):
        """Test appointment cancellation and slot availability restoration"""
        if not self.sample_appointment_id:
            self.log_test("Appointment Cancellation", False, "Missing appointment ID")
            return False, {}

        success, response = self.run_test(
            "Cancel Appointment", 
            "PUT", 
            f"appointments/{self.sample_appointment_id}/status", 
            200,
            params={"status": "cancelled"}
        )
        
        if success:
            # Check if slot becomes available again
            slot_success, slot_response = self.run_test(
                "Check Slot Availability After Cancellation", 
                "GET", 
                f"barbers/{self.sample_barber_id}/slots", 
                200
            )
            
            if slot_success and slot_response:
                cancelled_slot = next((slot for slot in slot_response if slot['id'] == self.sample_slot_id), None)
                if cancelled_slot:
                    is_available = cancelled_slot.get('is_available', False)
                    if is_available:
                        self.log_test("Slot Available After Cancellation", True, "Slot correctly marked as available after cancellation")
                    else:
                        self.log_test("Slot Available After Cancellation", False, "BUG: Slot not marked as available after cancellation")
        
        return success, response

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("🚀 Starting WowCut API Testing...")
        print("=" * 60)
        
        # Basic API tests
        self.test_health_check()
        self.test_sample_data_creation()
        
        # Authentication tests
        self.test_customer_login()
        self.test_barber_login()
        
        # Data retrieval tests
        self.test_get_nearby_barbers()
        self.test_barber_slots()
        
        # Critical booking flow tests
        print("\n🔍 CRITICAL SYNCHRONIZATION TESTS:")
        print("-" * 40)
        
        self.test_appointment_booking()
        self.test_slot_availability_after_booking()
        self.test_barber_appointments()
        self.test_customer_appointments()
        self.test_appointment_cancellation()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 TEST SUMMARY")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        # Identify critical issues
        critical_failures = [test for test in self.test_results if not test['success'] and 'CRITICAL' in test['details']]
        if critical_failures:
            print(f"\n🚨 CRITICAL ISSUES FOUND: {len(critical_failures)}")
            for failure in critical_failures:
                print(f"   - {failure['test_name']}: {failure['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = WowCutAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_api_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'tests_run': tester.tests_run,
                'tests_passed': tester.tests_passed,
                'success_rate': (tester.tests_passed/tester.tests_run)*100 if tester.tests_run > 0 else 0,
                'timestamp': datetime.now().isoformat()
            },
            'detailed_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())