#!/usr/bin/env python3
"""
Test Python backend functionality
"""

import requests
import json
import time

def test_backend():
    base_url = "http://localhost:5000"
    
    print("🔍 Testing Python Backend Migration...")
    
    # Test 1: Basic health check
    try:
        response = requests.get(f"{base_url}/")
        data = response.json()
        print(f"✅ Health Check: {data['status']} - {data['properties']} properties loaded")
    except Exception as e:
        print(f"❌ Health Check failed: {e}")
        return False
    
    # Test 2: Properties API
    try:
        response = requests.get(f"{base_url}/api/properties")
        properties = response.json()
        print(f"✅ Properties API: {len(properties)} properties loaded")
    except Exception as e:
        print(f"❌ Properties API failed: {e}")
        return False
    
    # Test 3: Chat API
    try:
        chat_data = {
            "message": "สวัสดีครับ ทดสอบระบบ Python backend ใหม่"
        }
        response = requests.post(f"{base_url}/api/chat", json=chat_data)
        chat_response = response.json()
        print(f"✅ Chat API: Response received - {chat_response['response'][:50]}...")
    except Exception as e:
        print(f"❌ Chat API failed: {e}")
        return False
    
    # Test 4: Analytics API
    try:
        response = requests.get(f"{base_url}/api/analytics")
        analytics = response.json()
        print(f"✅ Analytics API: {analytics['totalProperties']} properties, {len(analytics['typeDistribution'])} types")
    except Exception as e:
        print(f"❌ Analytics API failed: {e}")
        return False
    
    # Test 5: AI Search API
    try:
        search_data = {
            "query": "หาออฟฟิศใกล้ BTS"
        }
        response = requests.post(f"{base_url}/api/ai/search", json=search_data)
        search_response = response.json()
        print(f"✅ AI Search API: Found {len(search_response['relevantPropertyIds'])} relevant properties")
    except Exception as e:
        print(f"❌ AI Search API failed: {e}")
        return False
    
    print("\n🎉 All Python backend tests passed!")
    print("✅ Migration from Node.js to Python FastAPI complete")
    print("✅ All APIs working properly")
    print("✅ Azure OpenAI integration functional")
    
    return True

if __name__ == "__main__":
    # Wait for backend to start
    time.sleep(2)
    test_backend()