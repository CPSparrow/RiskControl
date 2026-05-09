"""Config 层 — 环境配置与常量

六层护盾架构第二层。
提供系统运行的配置参数，依赖 Types 层的枚举定义。
"""

from .settings import Settings, settings

__all__ = ["Settings", "settings"]
