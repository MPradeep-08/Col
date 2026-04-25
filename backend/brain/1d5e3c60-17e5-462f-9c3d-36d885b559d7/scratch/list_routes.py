import sys
import os
sys.path.append(os.path.join(os.getcwd(), "backend"))
from app.main import app
from fastapi.routing import APIRoute

for route in app.routes:
    if isinstance(route, APIRoute):
        print(f"{route.path} {route.methods}")
    else:
        print(f"{route.path} [Other: {type(route).__name__}]")
