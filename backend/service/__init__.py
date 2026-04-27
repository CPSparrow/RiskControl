"""Service 层 — 核心业务逻辑

六层护盾架构第四层。
纯业务逻辑，与平台无关——不关心 HTTP、消息队列、邮件。
只依赖 Types、Config、Repo 层。

当前模块：
- claim   — 案件生命周期（创建、补件、查询）
- review  — 审核裁决与状态机
- risk    — 风险模块适配
- payment — 模拟支付
- notification — 通知发送
- stats   — 看板统计
"""

from .claim import (
    ClaimError,
    create_claim,
    find_claims,
    get_claim_detail,
    resubmit_claim,
)
from .notification import send_notification
from .payment import PaymentError, process_payment
from .review import (
    ReviewError,
    find_pending_reviews,
    get_review_history,
    submit_review,
)
from .risk import RiskEvalPort, evaluate_submission_risk
from .stats import get_dashboard_summary, get_distributions

__all__ = [
    # claim
    "create_claim",
    "resubmit_claim",
    "get_claim_detail",
    "find_claims",
    "ClaimError",
    # review
    "submit_review",
    "find_pending_reviews",
    "get_review_history",
    "ReviewError",
    # risk
    "evaluate_submission_risk",
    "RiskEvalPort",
    # payment
    "process_payment",
    "PaymentError",
    # notification
    "send_notification",
    # stats
    "get_dashboard_summary",
    "get_distributions",
]
