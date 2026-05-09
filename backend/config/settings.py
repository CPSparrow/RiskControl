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

    database_url: str = "sqlite:///data/riskcontrol.db"
    """数据库连接地址。SQLite 文件统一存放在项目根目录下的 data/ 目录。"""

    default_admin_username: str = "admin"
    """系统首次启动时自动创建的默认管理员用户名。"""

    default_admin_password: str = "admin123"
    """系统首次启动时自动创建的默认管理员密码。建议首次使用后修改。"""

    port: int = 12354
    """服务监听端口，可通过环境变量 PORT 覆盖。"""

    host: str = "0.0.0.0"
    """服务监听地址，可通过环境变量 HOST 覆盖。"""


settings = Settings()
