"""
Local Test Suite for SwasthyaSetu ML Service
Tests model loading, maternal risk inference, and disease prediction logic.
"""

from fastapi.testclient import TestClient
from main import app, load_models

def run_all_tests():
    # Explicitly ensure models are loaded
    load_models()

    with TestClient(app) as client:
        # 1. Health check
        res = client.get("/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "healthy"
        assert data["models_loaded"]["maternal_risk_model"] is True
        assert data["models_loaded"]["disease_prediction_model"] is True
        print("[PASS] Health Check Endpoint verified.")

        # 2. Symptoms catalog
        res = client.get("/symptoms")
        assert res.status_code == 200
        data = res.json()
        assert data["total"] > 100
        print(f"[PASS] Symptoms Catalog verified ({data['total']} symptoms available).")

        # 3. Disease prediction (Dengue symptoms)
        payload = {
            "symptoms": ["high_fever", "joint_pain", "vomiting", "headache", "chills", "skin_rash"]
        }
        res = client.post("/predict/disease", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is True
        print(f"[PASS] Disease Prediction verified -> Predicted: {data['predicted_disease']} (Confidence: {data['confidence'] * 100:.1f}%, Severity: {data['severity']})")

        # 4. Maternal high risk prediction
        high_payload = {
            "age": 32,
            "systolic_bp": 150,
            "diastolic_bp": 98,
            "blood_sugar": 12.0,
            "body_temp": 100.4,
            "heart_rate": 86
        }
        res = client.post("/predict/maternal-risk", json=high_payload)
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is True
        assert data["risk_level"] in ["HIGH", "CRITICAL"]
        print(f"[PASS] Maternal High Risk verified -> Level: {data['risk_level']} (Score: {data['risk_score']}/100, Drivers: {data['primary_drivers']})")

        # 5. Maternal low risk prediction
        low_payload = {
            "age": 24,
            "systolic_bp": 115,
            "diastolic_bp": 75,
            "blood_sugar": 6.4,
            "body_temp": 98.6,
            "heart_rate": 72
        }
        res = client.post("/predict/maternal-risk", json=low_payload)
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is True
        assert data["risk_level"] == "LOW"
        print(f"[PASS] Maternal Low Risk verified -> Level: {data['risk_level']} (Score: {data['risk_score']}/100)")

if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("RUNNING SWASTHYASETU ML SERVICE VERIFICATION TEST SUITE")
    print("=" * 60)
    run_all_tests()
    print("=" * 60)
    print("ALL TESTS PASSED SUCCESSFULLY! READY FOR RENDER DEPLOYMENT")
    print("=" * 60 + "\n")
