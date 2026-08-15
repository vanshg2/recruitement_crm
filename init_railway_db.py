import os
os.environ["DB_HOST"] = "zephyr.proxy.rlwy.net"
os.environ["DB_PORT"] = "35128"
os.environ["DB_NAME"] = "railway"
os.environ["DB_USER"] = "root"
os.environ["DB_PASSWORD"] = "xwxiNrhElhGnSbEldEDmBqbTOjcomOKT"

from database.connection import init_database

print("Creating tables and seeding default data...")
init_database()
print("Done! Tables created successfully.")
print("Login with: admin / admin@123")