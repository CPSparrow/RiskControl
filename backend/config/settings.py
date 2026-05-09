"""Config 层 — 全局配置参数。

依赖: types（仅引用枚举无实际依赖）。
"""

from pydantic import BaseModel


class Settings(BaseModel):
    """全局配置——环境变量和特性开关的集中管理。

    当前为单线程演示模式，后续可按需接入 pydantic-settings 从环境变量加载。
    """

    max_appeal_count: int = 2
    """补件次数上限。达到此次数后再次全部拒付则案件终结。"""

    database_url: str = "sqlite:///riskcontrol.db"
    """数据库连接地址，默认使用项目根目录下的 SQLite 文件。"""


settings = Settings()
