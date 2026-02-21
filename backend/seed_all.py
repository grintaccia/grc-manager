"""
Unified seed script for the GRC Manager.

Seeds all demo data in a single command:
  - ISO 27001 controls + admin user (via init_db)
  - People + training records
  - Vendors
  - Documents

Usage (from Docker):
  docker compose exec backend python seed_all.py

Each seeder is idempotent — it checks for existing data before inserting.
"""

import logging

from init_db import init_db
from seed_people import seed_people
from seed_vendors import seed_vendors
from seed_documents import seed_documents

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def seed_all():
    """Run every seeder in the correct order."""
    logger.info("=== Starting full seed ===")

    # 1. Tables, controls, admin user
    logger.info("[1/4] Initializing DB + seeding controls & admin user...")
    init_db()

    # 2. People + training records
    logger.info("[2/4] Seeding people & training records...")
    seed_people()

    # 3. Vendors
    logger.info("[3/4] Seeding vendors...")
    seed_vendors()

    # 4. Documents
    logger.info("[4/4] Seeding documents...")
    seed_documents()

    logger.info("=== Full seed complete ===")


if __name__ == "__main__":
    seed_all()
