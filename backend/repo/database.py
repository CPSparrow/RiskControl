"""Repo 层 — 数据库引擎与会话工厂

使用 SQLAlchemy 2.0 同步引擎。
数据库 URL 来自 Config 层的 settings.database_url。
SQLite 文件统一存放在项目根目录下的 data/ 目录。

依赖: Config
"""

import bcrypt
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from ..config.settings import settings

_engine = create_engine(
    settings.database_url,
    echo=False,
    connect_args={"check_same_thread": False}
    if "sqlite" in settings.database_url
    else {},
)

SessionLocal = sessionmaker(bind=_engine, autocommit=False, autoflush=False)


def get_session() -> Session:
    """获取一个新的数据库会话。

    调用方负责在操作完成后关闭会话（通常通过 context manager 或 finally 块）。
    """
    return SessionLocal()


def create_all() -> None:
    """根据 ORM 模型创建所有数据库表（仅用于开发/测试初始化）。"""
    from . import models  # noqa: F401

    models.Base.metadata.create_all(bind=_engine)


def drop_all() -> None:
    """删除所有数据库表（仅用于测试清理）。"""
    from . import models  # noqa: F401

    models.Base.metadata.drop_all(bind=_engine)


def seed_default_admin() -> None:
    """系统首次启动时自动创建默认管理员账户。

    如果 accounts 表中尚不存在管理员账户，则使用 settings 中的
    default_admin_username / default_admin_password 创建一个。
    密码使用 bcrypt 哈希存储。
    """
    from . import models  # noqa: F401
    from sqlalchemy import select

    models.Base.metadata.create_all(bind=_engine)

    session = SessionLocal()
    try:
        existing = session.execute(
            select(models.AccountModel).where(models.AccountModel.role == "manager")
        ).scalar_one_or_none()

        if existing is None:
            password_hash = bcrypt.hashpw(
                settings.default_admin_password.encode(), bcrypt.gensalt()
            ).decode()
            session.add(
                models.AccountModel(
                    id="U_ADMIN",
                    username=settings.default_admin_username,
                    password_hash=password_hash,
                    display_name="系统管理员",
                    role="manager",
                    status="启用",
                )
            )
            session.commit()
    finally:
        session.close()
