"""add risk review cycle fields

Revision ID: d6e8f0a2b4c6
Revises: c5d7e9f1a3b5
Create Date: 2026-02-19 10:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "d6e8f0a2b4c6"
down_revision: Union[str, None] = "c5d7e9f1a3b5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("risks", sa.Column("next_review_date", sa.DateTime(timezone=True), nullable=True))
    op.add_column("risks", sa.Column("last_reviewed_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("risks", sa.Column("last_reviewed_by", sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column("risks", "last_reviewed_by")
    op.drop_column("risks", "last_reviewed_at")
    op.drop_column("risks", "next_review_date")
