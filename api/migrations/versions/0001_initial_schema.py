"""Initial schema: users + net_worth_snapshots + default user seed

Revision ID: 0001
Revises:
Create Date: 2026-07-06
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB, UUID

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String, unique=True, nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
            nullable=False,
        ),
    )

    op.create_table(
        "net_worth_snapshots",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("as_of_date", sa.String(7), nullable=False),
        sa.Column("data", JSONB, nullable=False),
        sa.Column("net_worth", sa.Numeric(14, 2), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("NOW()"),
            nullable=False,
        ),
        sa.UniqueConstraint("user_id", "as_of_date", name="uq_nws_user_date"),
    )

    # Seed the default personal user — literal cast avoids asyncpg VARCHAR/UUID mismatch
    op.execute(
        sa.text(
            f"INSERT INTO users (id) VALUES ('{DEFAULT_USER_ID}'::uuid) ON CONFLICT DO NOTHING"
        )
    )


def downgrade() -> None:
    op.drop_table("net_worth_snapshots")
    op.drop_table("users")
