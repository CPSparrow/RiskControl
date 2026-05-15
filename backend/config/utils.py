"""Config 层 — 通用工具函数

集中管理跨层共享的纯函数，避免在各 Service 中重复定义。

依赖: 无
"""

from datetime import datetime


def generate_id(prefix: str) -> str:
    """生成带前缀的唯一标识符。

    格式：{prefix}_{YYYYMMDDHHmmssffffff}
    用于 Claim / Submission / ClaimLine / Review / Payment / Notification 的主键生成。

    原先在 service/account.py, service/claim.py, service/review.py,
    service/payment.py, service/notification.py, service/stats.py 中有六处重复定义。
    """
    return f"{prefix}_{datetime.now().strftime('%Y%m%d%H%M%S%f')}"
