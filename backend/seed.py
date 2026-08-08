import urllib.request
import json
from app.db import SessionLocal, Destination

db = SessionLocal()

destinations = [
    # Plazas y Centros Comerciales
    {"name": "BlueMall Santo Domingo", "latitude": 18.473523, "longitude": -69.940428, "category": "Plaza Comercial"},
    {"name": "Ágora Mall", "latitude": 18.483664, "longitude": -69.937222, "category": "Plaza Comercial"},
    {"name": "Sambil Santo Domingo", "latitude": 18.4842, "longitude": -69.9142, "category": "Plaza Comercial"},
    {"name": "Downtown Center", "latitude": 18.4550, "longitude": -69.9452, "category": "Plaza Comercial"},
    {"name": "Galeria 360", "latitude": 18.4860, "longitude": -69.9348, "category": "Plaza Comercial"},
    {"name": "Megacentro", "latitude": 18.5065, "longitude": -69.8530, "category": "Plaza Comercial"},
    {"name": "Acropolis Business Mall", "latitude": 18.4715, "longitude": -69.9416, "category": "Plaza Comercial"},
    {"name": "Plaza Central", "latitude": 18.4682, "longitude": -69.9378, "category": "Plaza Comercial"},
    {"name": "Bella Vista Mall", "latitude": 18.4528, "longitude": -69.9419, "category": "Plaza Comercial"},
    {"name": "Occidental Mall", "latitude": 18.4855, "longitude": -69.9850, "category": "Plaza Comercial"},

    # Universidades e Instituciones Educativas
    {"name": "Universidad Autónoma de Santo Domingo (UASD)", "latitude": 18.4607, "longitude": -69.9231, "category": "Universidad"},
    {"name": "Instituto Tecnológico de Santo Domingo (INTEC)", "latitude": 18.4880, "longitude": -69.9625, "category": "Universidad"},
    {"name": "Universidad Iberoamericana (UNIBE)", "latitude": 18.4690, "longitude": -69.9070, "category": "Universidad"},
    {"name": "Pontificia Universidad Católica Madre y Maestra (PUCMM)", "latitude": 18.4635, "longitude": -69.9325, "category": "Universidad"},
    {"name": "Universidad APEC (UNAPEC)", "latitude": 18.4720, "longitude": -69.9140, "category": "Universidad"},

    # Hospitales y Centros de Salud
    {"name": "Hospital General Plaza de la Salud", "latitude": 18.4870, "longitude": -69.9242, "category": "Hospital"},
    {"name": "CEDIMAT", "latitude": 18.4878, "longitude": -69.9248, "category": "Hospital"},
    {"name": "Centro Médico Dominicano", "latitude": 18.4552, "longitude": -69.9390, "category": "Hospital"},
    {"name": "Clinica Abreu", "latitude": 18.4695, "longitude": -69.8965, "category": "Hospital"},
    {"name": "Hospital Robert Reid Cabral", "latitude": 18.4560, "longitude": -69.9215, "category": "Hospital"},

    # Parques, Zonas Turísticas y Cultura
    {"name": "Jardín Botánico Nacional", "latitude": 18.4912, "longitude": -69.9497, "category": "Parque"},
    {"name": "Parque Iberoamérica", "latitude": 18.4633, "longitude": -69.9189, "category": "Parque"},
    {"name": "Parque Mirador Sur", "latitude": 18.4410, "longitude": -69.9480, "category": "Parque"},
    {"name": "Zona Colonial (Alcázar de Colón)", "latitude": 18.4770, "longitude": -69.8825, "category": "Turismo"},
    {"name": "Catedral Primada de América", "latitude": 18.4728, "longitude": -69.8838, "category": "Turismo"},
    {"name": "Plaza de la Cultura Juan Pablo Duarte", "latitude": 18.4698, "longitude": -69.9102, "category": "Cultura"},
    {"name": "Faro a Colón", "latitude": 18.4795, "longitude": -69.8678, "category": "Monumento"},
    {"name": "Plaza de la Bandera", "latitude": 18.4526, "longitude": -69.9653, "category": "Monumento"},

    # Estadios y Deportes
    {"name": "Estadio Quisqueya Juan Marichal", "latitude": 18.4862, "longitude": -69.9300, "category": "Deporte"},
    {"name": "Centro Olímpico Juan Pablo Duarte", "latitude": 18.4764, "longitude": -69.9192, "category": "Deporte"},

    # Transporte y Estaciones de Metro
    {"name": "Estación Metro Juan Pablo Duarte", "latitude": 18.4785, "longitude": -69.9175, "category": "Metro"},
    {"name": "Estación Metro Centro Olímpico", "latitude": 18.4760, "longitude": -69.9195, "category": "Metro"},
    {"name": "Estación Metro Pedro Mir", "latitude": 18.4720, "longitude": -69.9410, "category": "Metro"},
    {"name": "Aeropuerto Internacional La Isabela (JBQ)", "latitude": 18.5724, "longitude": -69.9861, "category": "Aeropuerto"},
    {"name": "Aeropuerto Internacional de Las Américas (SDQ)", "latitude": 18.4297, "longitude": -69.6689, "category": "Aeropuerto"},

    # Gobierno y Oficinas Públicas
    {"name": "Palacio Nacional de la República Dominicana", "latitude": 18.4741, "longitude": -69.8972, "category": "Gobierno"},
    {"name": "Congreso Nacional", "latitude": 18.4485, "longitude": -69.9305, "category": "Gobierno"},
    {"name": "Junta Central Electoral (JCE)", "latitude": 18.4520, "longitude": -69.9640, "category": "Gobierno"},
    {"name": "Superintendencia de Bancos", "latitude": 18.4705, "longitude": -69.9400, "category": "Gobierno"},

    # Supermercados y Comercios
    {"name": "Supermercado Nacional (Winston Churchill)", "latitude": 18.4670, "longitude": -69.9412, "category": "Supermercado"},
    {"name": "Sirena Multicentro Winston Churchill", "latitude": 18.4700, "longitude": -69.9410, "category": "Supermercado"},
    {"name": "Jumbo Luperón", "latitude": 18.4680, "longitude": -69.9710, "category": "Supermercado"},
    {"name": "IKEA Santo Domingo", "latitude": 18.4852, "longitude": -69.9350, "category": "Comercio"}
]

# Limpiar tabla e insertar destinos actualizados
db.query(Destination).delete()
db.commit()

for item in destinations:
    dest = Destination(**item)
    db.add(dest)

db.commit()
print(f"Base de datos de destinos de Santo Domingo inicializada con éxito ({len(destinations)} destinos cargados).")
db.close()
