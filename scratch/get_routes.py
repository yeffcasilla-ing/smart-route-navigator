import urllib.request
import json

def get_route(start, end):
    # OSRM format is longitude,latitude
    url = f"http://router.project-osrm.org/route/v1/driving/{start[1]},{start[0]};{end[1]},{end[0]}?geometries=geojson&overview=full"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            coords = data['routes'][0]['geometry']['coordinates']
            # OSRM returns [lon, lat], we need {latitude: lat, longitude: lon}
            formatted = [f"{{ latitude: {lat}, longitude: {lon} }}" for lon, lat in coords]
            return ",\n        ".join(formatted)
    except Exception as e:
        return str(e)

print("--- BlueMall Main Route (Churchill Sur) ---")
# Churchill / 27 de Febrero to BlueMall (Gustavo Mejia Ricart)
# Approx: 18.468249, -69.941793 (Churchill/27) to 18.473523, -69.940428 (BlueMall)
print(get_route((18.468249, -69.941793), (18.473523, -69.940428)))

print("\n--- Agora Mall Main Route (Churchill Norte -> Kennedy Este) ---")
# Churchill / 27 de Febrero to Agora Mall
# Approx: 18.468249, -69.941793 to 18.483664, -69.937222 (Agora)
print(get_route((18.468249, -69.941793), (18.483664, -69.937222)))
