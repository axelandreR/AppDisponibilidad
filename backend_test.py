import requests
import sys
import json
from datetime import datetime

class InstructorSystemTester:
    def __init__(self, base_url="https://schedule-planner-15.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.instructor_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_instructor_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        if headers:
            default_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"instructor_id": "ADMIN001", "dni": "12345678"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
            return True
        return False

    def test_get_instructors(self):
        """Test getting instructors list (admin only)"""
        if not self.admin_token:
            print("❌ No admin token available")
            return False
            
        success, response = self.run_test(
            "Get Instructors List",
            "GET",
            "instructors",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success:
            print(f"   Found {len(response)} instructors")
        return success

    def test_create_instructor(self):
        """Test creating a new instructor"""
        if not self.admin_token:
            print("❌ No admin token available")
            return False

        timestamp = datetime.now().strftime("%H%M%S")
        self.created_instructor_id = f"TEST{timestamp}"
        
        success, response = self.run_test(
            "Create Instructor",
            "POST",
            "instructors",
            200,
            data={
                "instructor_id": self.created_instructor_id,
                "dni": "87654321",
                "nombre": f"Test Instructor {timestamp}",
                "email": f"test{timestamp}@example.com",
                "rol": "instructor"
            },
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        if success:
            print(f"   Created instructor: {self.created_instructor_id}")
        return success

    def test_instructor_login(self):
        """Test instructor login with created instructor"""
        if not self.created_instructor_id:
            print("❌ No instructor created to test login")
            return False
            
        success, response = self.run_test(
            "Instructor Login",
            "POST",
            "auth/login",
            200,
            data={"instructor_id": self.created_instructor_id, "dni": "87654321"}
        )
        if success and 'token' in response:
            self.instructor_token = response['token']
            print(f"   Instructor token obtained: {self.instructor_token[:20]}...")
            return True
        return False

    def test_get_availability(self):
        """Test getting instructor availability"""
        if not self.instructor_token or not self.created_instructor_id:
            print("❌ No instructor token or ID available")
            return False
            
        success, response = self.run_test(
            "Get Availability",
            "GET",
            f"availability/{self.created_instructor_id}?semana=2025-W03",
            200,
            headers={"Authorization": f"Bearer {self.instructor_token}"}
        )
        return success

    def test_create_availability(self):
        """Test creating/updating availability"""
        if not self.instructor_token or not self.created_instructor_id:
            print("❌ No instructor token or ID available")
            return False

        availability_data = {
            "instructor_id": self.created_instructor_id,
            "semana": "2025-W03",
            "lunes": [
                {"hora_inicio": "08:00", "hora_fin": "08:30", "disponible": True},
                {"hora_inicio": "08:30", "hora_fin": "09:00", "disponible": True}
            ],
            "martes": [
                {"hora_inicio": "10:00", "hora_fin": "10:30", "disponible": True}
            ],
            "miercoles": [],
            "jueves": [],
            "viernes": [],
            "sabado": [],
            "domingo": []
        }
        
        success, response = self.run_test(
            "Create/Update Availability",
            "POST",
            "availability",
            200,
            data=availability_data,
            headers={"Authorization": f"Bearer {self.instructor_token}"}
        )
        return success

    def test_update_instructor(self):
        """Test updating instructor"""
        if not self.admin_token or not self.created_instructor_id:
            print("❌ No admin token or instructor ID available")
            return False
            
        success, response = self.run_test(
            "Update Instructor",
            "PUT",
            f"instructors/{self.created_instructor_id}",
            200,
            data={"nombre": "Updated Test Instructor"},
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success

    def test_delete_instructor(self):
        """Test deleting instructor"""
        if not self.admin_token or not self.created_instructor_id:
            print("❌ No admin token or instructor ID available")
            return False
            
        success, response = self.run_test(
            "Delete Instructor",
            "DELETE",
            f"instructors/{self.created_instructor_id}",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success

    def test_unauthorized_access(self):
        """Test unauthorized access to admin endpoints"""
        success, response = self.run_test(
            "Unauthorized Access (should fail)",
            "GET",
            "instructors",
            401  # Should fail without token
        )
        return success

def main():
    print("🚀 Starting Instructor System Backend Tests")
    print("=" * 50)
    
    tester = InstructorSystemTester()
    
    # Test sequence
    tests = [
        ("Admin Login", tester.test_admin_login),
        ("Unauthorized Access", tester.test_unauthorized_access),
        ("Get Instructors List", tester.test_get_instructors),
        ("Create Instructor", tester.test_create_instructor),
        ("Instructor Login", tester.test_instructor_login),
        ("Get Availability", tester.test_get_availability),
        ("Create Availability", tester.test_create_availability),
        ("Update Instructor", tester.test_update_instructor),
        ("Delete Instructor", tester.test_delete_instructor)
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print results
    print("\n" + "=" * 50)
    print("📊 TEST RESULTS")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed tests: {', '.join(failed_tests)}")
        return 1
    else:
        print("\n✅ All tests passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())