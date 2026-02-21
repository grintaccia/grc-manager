"""add document review workflow fields

Revision ID: c5d7e9f1a3b5
Revises: b4c6d8e0f2a3
Create Date: 2026-02-19
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "c5d7e9f1a3b5"
down_revision = "b4c6d8e0f2a3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("documents", sa.Column("reviewer_email", sa.String(), nullable=True))
    op.add_column("documents", sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("documents", sa.Column("reviewed_by", sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column("documents", "reviewed_by")
    op.drop_column("documents", "reviewed_at")
    op.drop_column("documents", "reviewer_email")
