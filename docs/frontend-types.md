# 前端数据契约速查

以下类型定义在 `backend/types/` 中，完整定义请用 `python export_schema.py` 导出 JSON Schema，
或直接查看对应 `.py` 文件中的 Pydantic 类。

## API 路径约定

所有 API 统一使用 `/api/v1/` 前缀，资源名与类型模块对应：

| 方法 | 路径 | 请求体 | 响应数据 |
|------|------|--------|----------|
| GET | `/api/v1/claims` | — | `list[Claim]`（含分页） |
| POST | `/api/v1/claims` | `CreateClaimRequest` | `Claim` |
| GET | `/api/v1/claims/{claim_id}` | — | `Claim`（含详情） |
| POST | `/api/v1/claims/{claim_id}/resubmissions` | `ResubmitClaimRequest` | `Claim` |
| GET | `/api/v1/claims/{claim_id}/payment` | — | `PaymentInfo` |
| GET | `/api/v1/claims/{claim_id}/notifications` | — | `list[NotificationRecord]` |
| GET | `/api/v1/reviews/pending` | — | `list[Claim]`（待审核） |
| POST | `/api/v1/reviews` | `SubmitReviewRequest` | `ReviewBatch` |
| GET | `/api/v1/reviews/{claim_id}` | — | `list[ReviewBatch]` |
| POST | `/api/v1/risk/evaluate` | — | `RiskResult` |
| GET | `/api/v1/dashboard/summary` | — | 看板指标 |
| GET | `/api/v1/dashboard/distributions` | — | 分布统计 |
| GET | `/api/v1/meta/enums` | — | 枚举字典 |
| GET | `/api/v1/meta/roles` | — | 角色列表 |
| GET | `/api/v1/meta/fields` | — | 字段中文解释 |

## 接口响应数据（GET 返回）

| 类型 | 文件 | 用途 |
|------|------|------|
| `Claim` | `claim.py` | 案件详情/列表项 |
| `ApplicantSummary` | `claim.py` | 申请人信息（内嵌于 Claim） |
| `Submission` | `submission.py` | 提交版本详情（含明细列表 + 风险结果） |
| `SubmissionSummary` | `submission.py` | 提交版本摘要（列表页轻量展示） |
| `SubmissionHistoryItem` | `submission.py` | 历史版本项（详情页版本追溯） |
| `ClaimLine` | `claim_line.py` | 费用明细（含行级风险结果） |
| `ReviewBatch` | `review.py` | 审核批次记录（含明细裁决列表） |
| `ReviewLineDecision` | `review.py` | 单条明细裁决结果 |
| `ReviewEvidence` | `review.py` | 审核引用的证据信息 |
| `PaymentInfo` | `payment.py` | 支付结果 |
| `NotificationRecord` | `notification.py` | 通知记录 |

## 接口请求体（POST 发送）

| 类型 | 文件 | 用途 |
|------|------|------|
| `CreateClaimRequest` | `claim.py` | 创建案件 |
| `ResubmitClaimRequest` | `claim.py` | 补件重提 |
| `SubmitReviewRequest` | `review.py` | 提交审核裁决 |

## 风险结果（内嵌于 Submission / ClaimLine）

| 类型 | 文件 | 用途 |
|------|------|------|
| `RiskResult` | `risk.py` | 提交级综合风险结果 |
| `LineRiskResult` | `risk.py` | 行级风险结果 |
| `HitRule` | `risk.py` | 命中的规则 |
| `FocusLine` | `risk.py` | 重点关注明细 |
| `ModelResult` | `risk.py` | 单算法/规则引擎结果 |
| `ClaimRiskInput` | `risk_input.py` | 算法模块输入（案件级） |
| `ClaimLineRiskInput` | `risk_input.py` | 算法模块输入（明细级） |

## 输入辅助

| 类型 | 文件 | 用途 |
|------|------|------|
| `ClaimLineCreate` | `claim_line.py` | 创建/补件时的单条明细输入 |
| `ClaimInfoInput` | `claim.py` | 创建案件时的补充信息 |

## 枚举（`enums.py`）

`ProcessStatus` `DecisionSummary` `PaymentStatus` `RiskLevel`
`ReviewPriority` `LineDecision` `LineStatus` `ReviewBatchResult`
`NotificationStatus` `ModelResultType` `RuleTargetLevel` `RiskEvalStatus`
