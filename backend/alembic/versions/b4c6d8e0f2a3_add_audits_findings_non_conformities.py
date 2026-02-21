"""add_audits_findings_non_conformities

Revision ID: b4c6d8e0f2a3
Revises: a3b5c7d9e1f2
Create Date: 2026-02-19 15:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b4c6d8e0f2a3'
down_revision: Union[str, None] = 'a3b5c7d9e1f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Audits table
    op.create_table(
        'audits',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('audit_type', sa.Enum('INTERNAL', 'EXTERNAL', name='audittype'), nullable=True),
        sa.Column('status', sa.Enum('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CLOSED', name='auditstatus'), nullable=True),
        sa.Column('scope', sa.Text(), nullable=True),
        sa.Column('lead_auditor', sa.String(), nullable=True),
        sa.Column('objectives', sa.Text(), nullable=True),
        sa.Column('planned_start', sa.DateTime(timezone=True), nullable=True),
        sa.Column('planned_end', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_start', sa.DateTime(timezone=True), nullable=True),
        sa.Column('actual_end', sa.DateTime(timezone=True), nullable=True),
        sa.Column('conclusion', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_audits_id', 'audits', ['id'])

    # Audit Findings table
    op.create_table(
        'audit_findings',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('audit_id', sa.Integer(), sa.ForeignKey('audits.id'), nullable=False),
        sa.Column('control_id', sa.String(), sa.ForeignKey('controls.id'), nullable=True),
        sa.Column('finding_type', sa.Enum('OBSERVATION', 'MINOR_NC', 'MAJOR_NC', 'OPPORTUNITY', name='findingtype'), nullable=True),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('evidence_ref', sa.Text(), nullable=True),
        sa.Column('status', sa.Enum('OPEN', 'IN_PROGRESS', 'CLOSED', name='findingstatus'), nullable=True),
        sa.Column('due_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_audit_findings_id', 'audit_findings', ['id'])

    # Non-Conformities table
    op.create_table(
        'non_conformities',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('nc_number', sa.String(), nullable=False, unique=True),
        sa.Column('finding_id', sa.Integer(), sa.ForeignKey('audit_findings.id'), nullable=True),
        sa.Column('title', sa.String(), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('severity', sa.Enum('MINOR', 'MAJOR', name='ncseverity'), nullable=True),
        sa.Column('root_cause', sa.Text(), nullable=True),
        sa.Column('corrective_action', sa.Text(), nullable=True),
        sa.Column('preventive_action', sa.Text(), nullable=True),
        sa.Column('status', sa.Enum('OPEN', 'INVESTIGATION', 'ACTION_PLANNED', 'ACTION_IMPLEMENTED', 'VERIFIED', 'CLOSED', name='ncstatus'), nullable=True),
        sa.Column('responsible', sa.String(), nullable=True),
        sa.Column('due_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('closed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_non_conformities_id', 'non_conformities', ['id'])
    op.create_index('ix_non_conformities_nc_number', 'non_conformities', ['nc_number'])


def downgrade() -> None:
    op.drop_table('non_conformities')
    op.drop_table('audit_findings')
    op.drop_table('audits')
    # Drop enum types
    sa.Enum(name='ncstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='ncseverity').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='findingstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='findingtype').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='auditstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='audittype').drop(op.get_bind(), checkfirst=True)
