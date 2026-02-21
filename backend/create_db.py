import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from config import settings
import sys

def create_database():
    dbname = settings.POSTGRES_DB or "grc_db"
    user = settings.POSTGRES_USER or "postgres"
    password = settings.POSTGRES_PASSWORD or "postgres"
    host = settings.POSTGRES_SERVER or "localhost"
    port = settings.POSTGRES_PORT or "5432"

    print(f"Attempting to connect to postgres@{host}:{port} to create '{dbname}'...")

    try:
        # Connect to 'postgres' system database
        conn = psycopg2.connect(dbname="postgres", user=user, password=password, host=host, port=port)
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cur = conn.cursor()
        
        # Check if DB exists
        cur.execute(f"SELECT 1 FROM pg_catalog.pg_database WHERE datname = '{dbname}'")
        exists = cur.fetchone()
        
        if not exists:
            print(f"Creating database {dbname}...")
            cur.execute(f"CREATE DATABASE {dbname}")
            print("Database created successfully.")
        else:
            print(f"Database {dbname} already exists.")
            
        cur.close()
        conn.close()
    except Exception as e:
        print(f"Error creating database: {e}")
        sys.exit(1)

if __name__ == "__main__":
    create_database()
