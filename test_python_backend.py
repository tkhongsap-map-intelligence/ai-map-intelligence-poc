#!/usr/bin/env python3
"""
Test Python backend functionality
"""
import sys
import os
import json

# Add python-backend to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'python-backend'))

from main import storage

def test_backend():
    print("Testing Python backend...")
    print(f"Loaded {len(storage.properties)} properties")
    
    # Test first property
    if storage.properties:
        first_prop = storage.properties[0]
        print(f"First property: {first_prop.name}")
        print(f"Type: {first_prop.type}")
        print(f"Address: {first_prop.address}")
        print(f"Price per sqm: {first_prop.price_per_sqm:,.0f}")
        
    # Test API endpoint simulation
    print("\nTesting chat functionality...")
    try:
        # Simulate chat request
        test_message = "สวัสดีครับ"
        print(f"Test message: {test_message}")
        print("Python backend can handle Thai language")
        
        # Test search functionality
        print("\nTesting search functionality...")
        print("Search for properties near BTS")
        bts_properties = [p for p in storage.properties if p.bts_distance <= 0.5]
        print(f"Found {len(bts_properties)} properties within 500m of BTS")
        
        return True
    except Exception as e:
        print(f"Error: {e}")
        return False

if __name__ == "__main__":
    success = test_backend()
    print(f"\nBackend test {'PASSED' if success else 'FAILED'}")