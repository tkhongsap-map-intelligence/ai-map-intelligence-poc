import requests
import sys
from pathlib import Path
from datetime import datetime

# Add project root to Python path
project_root = str(Path(__file__).resolve().parents[4])
if project_root not in sys.path:
    sys.path.append(project_root)

from config import AQICN_KEY, TMD_API_KEY

# ------------------ AQI/PM2.5/PM10 ------------------
def interpret_aqi(aqi):
    if aqi is None:
        return "ไม่พบข้อมูล AQI"
    if 0 <= aqi <= 50:
        return "ดี"
    elif 51 <= aqi <= 100:
        return "ปานกลาง"
    elif 101 <= aqi <= 150:
        return "ไม่ดีต่อสุขภาพสำหรับกลุ่มที่ไวต่อมลพิษทางอากาศ หรือกลุ่มที่แพ้อากาศง่าย"
    elif 151 <= aqi <= 200:
        return "มีผลกระทบต่อสุขภาพ"
    elif 201 <= aqi <= 300:
        return "อันตรายต่อสุขภาพเป็นอย่างมาก"
    elif aqi > 300:
        return "เสี่ยงอันตราย"
    else:
        return "ไม่พบข้อมูล AQI"

def get_pm_data(lat, lon):
    url = "https://api.waqi.info/feed/here/"
    params = {
        "token": AQICN_KEY,
        "lat": lat,
        "lng": lon
    }
    response = requests.get(url, params=params)
    if response.status_code == 200:
        data = response.json()
        if data.get("status") == "ok":
            pm25 = data["data"].get("iaqi", {}).get("pm25", {}).get("v")
            pm10 = data["data"].get("iaqi", {}).get("pm10", {}).get("v")
            aqi = data["data"].get("aqi")
            return {
                "pm25": pm25,
                "pm10": pm10,
                "aqi": aqi,
                "aqi_desc": interpret_aqi(aqi)
            }
        else:
            return {"error": f"API status not ok: {data.get('status')}"}
    else:
        return {"error": f"Request failed with status code: {response.status_code}"}

# ------------------ TMD Forecast ------------------
cond_map = {
    1: "ท้องฟ้าแจ่มใส (Clear)",
    2: "มีเมฆบางส่วน (Partly cloudy)",
    3: "เมฆเป็นส่วนมาก (Cloudy)",
    4: "มีเมฆมาก (Overcast)",
    5: "ฝนตกเล็กน้อย (Light rain)",
    6: "ฝนปานกลาง (Moderate rain)",
    7: "ฝนตกหนัก (Heavy rain)",
    8: "ฝนฟ้าคะนอง (Thunderstorm)",
    9: "อากาศหนาวจัด (Very cold)",
    10: "อากาศหนาว (Cold)",
    11: "อากาศเย็น (Cool)",
    12: "อากาศร้อนจัด (Very hot)"
}

def interpret_cond(cond):
    return cond_map.get(cond, f"ไม่ทราบรหัสสภาพอากาศ ({cond})")

def get_tmd_forecast(lat, lon, date=None, hour=None):
    now = datetime.now()
    current_date = date or now.strftime("%Y-%m-%d")
    current_hour = hour if hour is not None else now.hour
    url = "https://data.tmd.go.th/nwpapi/v1/forecast/location/hourly/at"
    params = {
        "lat": lat,
        "lon": lon,
        "date": current_date,
        "hour": current_hour,
        "duration": 24 - current_hour,
        "fields": "tc,rain,cond"
    }
    headers = {
        "Authorization": f"Bearer {TMD_API_KEY}"
    }
    response = requests.get(url, params=params, headers=headers)
    try:
        data = response.json()
        forecasts = data.get('WeatherForecasts', [])
        result = []
        for wf in forecasts:
            location = wf.get('location', {})
            lat = location.get('lat')
            lon = location.get('lon')
            for forecast in wf.get('forecasts', []):
                time = forecast.get('time')
                data_f = forecast.get('data', {})
                cond = data_f.get('cond')
                tc = data_f.get('tc')
                rain = data_f.get('rain')
                result.append({
                    "time": time,
                    "lat": lat,
                    "lon": lon,
                    "tc": tc,
                    "rain": rain,
                    "cond": cond,
                    "cond_desc": interpret_cond(cond)
                })
        return result
    except Exception as e:
        return {"error": str(e)}

# ------------------ ตัวอย่างการใช้งาน ------------------
if __name__ == "__main__":
    try:
        print("--- ข้อมูล AQI/PM2.5/PM10 ---")
        pm_data = get_pm_data(15.12416199869443, 101.48511841893196)
        print(pm_data)

        print("\n--- ข้อมูลพยากรณ์อากาศ TMD ---")
        tmd_data = get_tmd_forecast(15.12416199869443, 101.48511841893196)
        for item in tmd_data if isinstance(tmd_data, list) else []:
            print(item)
        if isinstance(tmd_data, dict) and "error" in tmd_data:
            print(tmd_data["error"])
    except Exception as e:
        print(f"Error: {e}") 