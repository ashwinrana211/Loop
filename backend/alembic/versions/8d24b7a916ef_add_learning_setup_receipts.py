"""Add receipts for retry-safe learning setup.

Revision ID: 8d24b7a916ef
Revises: 55c633827be6
"""
from alembic import op
import sqlalchemy as sa

revision = "8d24b7a916ef"
down_revision = "55c633827be6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "learning_setups",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("request_id", sa.String(36), nullable=False),
        sa.Column("payload_hash", sa.String(64), nullable=False),
        sa.Column("subject_id", sa.Integer(), sa.ForeignKey("subjects.id", ondelete="SET NULL")),
        sa.Column("topic_id", sa.Integer(), sa.ForeignKey("topics.id", ondelete="SET NULL")),
        sa.Column("conversation_id", sa.Integer(), sa.ForeignKey("conversations.id", ondelete="SET NULL")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("user_id", "request_id", name="uq_learning_setup_request"),
    )


def downgrade() -> None:
    op.drop_table("learning_setups")
