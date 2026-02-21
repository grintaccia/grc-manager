"""initial_schema

Revision ID: 737ec3f552ae
Revises: 
Create Date: 2026-02-18 14:34:39.841928

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '737ec3f552ae'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Users (must come first — referenced by FK from other tables)
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('email', sa.String(), unique=True, index=True),
        sa.Column('full_name', sa.String()),
        sa.Column('role', sa.Enum('ADMIN', 'CONTRIBUTOR', 'VIEWER', name='role'), default='VIEWER'),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('hashed_password', sa.String(), nullable=True),
        sa.Column('source', sa.String(), default='local'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Assets
    op.create_table(
        'assets',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('name', sa.String(), index=True),
        sa.Column('type', sa.Enum('DATA', 'HARDWARE', 'SOFTWARE', 'PEOPLE', 'SERVICE', 'VENDOR', 'LOCATION', name='assettype')),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('confidentiality', sa.Integer(), default=1),
        sa.Column('integrity', sa.Integer(), default=1),
        sa.Column('availability', sa.Integer(), default=1),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('external_id', sa.String(), nullable=True),
        sa.Column('source', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Controls
    op.create_table(
        'controls',
        sa.Column('id', sa.String(), primary_key=True, index=True),
        sa.Column('title', sa.String()),
        sa.Column('domain', sa.String()),
        sa.Column('objective', sa.Text()),
        sa.Column('description', sa.Text()),
        sa.Column('guidance', sa.Text(), nullable=True),
        sa.Column('status', sa.Enum('NOT_STARTED', 'PLANNED', 'IN_PROGRESS', 'IMPLEMENTED', 'TESTED', 'VERIFIED', name='controlstatus'), default='NOT_STARTED'),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Risk Categories
    op.create_table(
        'risk_categories',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('name', sa.String(), unique=True, index=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Risk Owners
    op.create_table(
        'risk_owners',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('name', sa.String(), unique=True, index=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Risks
    op.create_table(
        'risks',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('risk_id', sa.String(), unique=True, index=True),
        sa.Column('title', sa.String()),
        sa.Column('description', sa.Text()),
        sa.Column('asset_id', sa.Integer(), sa.ForeignKey('assets.id')),
        sa.Column('risk_category_id', sa.Integer(), sa.ForeignKey('risk_categories.id'), nullable=True),
        sa.Column('threat', sa.Text(), nullable=True),
        sa.Column('vulnerability', sa.Text(), nullable=True),
        sa.Column('likelihood', sa.Integer()),
        sa.Column('impact', sa.Integer()),
        sa.Column('risk_level', sa.Integer()),
        sa.Column('treatment_option', sa.Enum('TBD', 'MITIGATE', 'TRANSFER_SHARE', 'ACCEPT', 'AVOID', name='treatmentoption'), default='TBD'),
        sa.Column('controls_annex_a', sa.JSON(), nullable=True),
        sa.Column('controls_to_implement', sa.Text(), nullable=True),
        sa.Column('treatment_plan', sa.Text(), nullable=True),
        sa.Column('residual_likelihood', sa.Integer(), nullable=True),
        sa.Column('residual_impact', sa.Integer(), nullable=True),
        sa.Column('residual_risk', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('UNPLANNED', 'PLANNED', 'IN_PROGRESS', 'ACCEPTED', 'IMPLEMENTED', name='riskstatus'), default='UNPLANNED'),
        sa.Column('risk_owner_id', sa.Integer(), sa.ForeignKey('risk_owners.id'), nullable=True),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Evidence
    op.create_table(
        'evidence',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('title', sa.String()),
        sa.Column('file_path', sa.String(), nullable=True),
        sa.Column('url', sa.String(), nullable=True),
        sa.Column('control_id', sa.String(), sa.ForeignKey('controls.id')),
        sa.Column('collected_by', sa.String(), default='system'),
        sa.Column('integration_source', sa.String(), nullable=True),
        sa.Column('collected_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('is_automated', sa.Boolean(), default=False),
    )

    # People
    op.create_table(
        'people',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('email', sa.String(), unique=True, index=True),
        sa.Column('full_name', sa.String()),
        sa.Column('department', sa.String(), nullable=True),
        sa.Column('job_title', sa.String(), nullable=True),
        sa.Column('manager_email', sa.String(), nullable=True),
        sa.Column('mfa_enabled', sa.Boolean(), default=False),
        sa.Column('is_privileged', sa.Boolean(), default=False),
        sa.Column('status', sa.String(), default='active'),
        sa.Column('last_login', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Vendors
    op.create_table(
        'vendors',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('name', sa.String(), index=True),
        sa.Column('contact_name', sa.String(), nullable=True),
        sa.Column('contact_email', sa.String(), nullable=True),
        sa.Column('criticality', sa.String()),
        sa.Column('status', sa.String()),
        sa.Column('contract_start', sa.DateTime(timezone=True), nullable=True),
        sa.Column('contract_end', sa.DateTime(timezone=True), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Training Records
    op.create_table(
        'training_records',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('people.id')),
        sa.Column('campaign_name', sa.String()),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('status', sa.String()),
        sa.Column('due_date', sa.DateTime(timezone=True), nullable=True),
    )

    # Documents
    op.create_table(
        'documents',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('code', sa.String(), index=True),
        sa.Column('title', sa.String()),
        sa.Column('type', sa.String()),
        sa.Column('status', sa.Enum('DRAFT', 'REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED', name='documentstatus'), default='DRAFT'),
        sa.Column('version', sa.String(), default='1.0'),
        sa.Column('google_drive_url', sa.String(), nullable=True),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('next_review_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # SoA Entries
    op.create_table(
        'soa_entries',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('control_id', sa.String(), sa.ForeignKey('controls.id'), unique=True),
        sa.Column('is_applicable', sa.Boolean(), default=True),
        sa.Column('justification', sa.Text(), nullable=True),
        sa.Column('implementation_details', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Integrations
    op.create_table(
        'integrations',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('provider', sa.String(), unique=True),
        sa.Column('status', sa.String()),
        sa.Column('config', sa.JSON(), nullable=True),
        sa.Column('last_sync_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Audit Log
    op.create_table(
        'audit_log',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_email', sa.String()),
        sa.Column('action', sa.String()),
        sa.Column('resource_type', sa.String()),
        sa.Column('resource_id', sa.String()),
        sa.Column('details', sa.JSON(), nullable=True),
        sa.Column('ip_address', sa.String(), nullable=True),
        sa.Column('timestamp', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table('audit_log')
    op.drop_table('integrations')
    op.drop_table('soa_entries')
    op.drop_table('documents')
    op.drop_table('training_records')
    op.drop_table('vendors')
    op.drop_table('people')
    op.drop_table('evidence')
    op.drop_table('risks')
    op.drop_table('risk_owners')
    op.drop_table('risk_categories')
    op.drop_table('controls')
    op.drop_table('assets')
    op.drop_table('users')

    # Drop enum types
    sa.Enum(name='role').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='assettype').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='controlstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='treatmentoption').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='riskstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='documentstatus').drop(op.get_bind(), checkfirst=True)
