# 前端数据契约

> 本文件从 `backend/types/` 编译生成，是前后端共用的数据形态定义。
> 所有类型均为 Pydantic v2 模型，字段标注 `| None` 表示可选（JSON 中可省略或为 null）。

---

## 一、枚举

```python
ProcessStatus    = "待审核" | "待补件" | "已通过" | "已完成" | "已终结"
DecisionSummary  = "未决" | "全部通过" | "部分通过" | "全部拒付"
PaymentStatus    = "不适用" | "支付中" | "已支付" | "支付失败"
RiskLevel        = "低" | "中" | "高"
ReviewPriority   = "普通" | "优先复核" | "立即处理"
LineDecision     = "AC" | "RJ"                    # 明细裁决：AC=通过 RJ=拒付
LineStatus       = "AC" | "RJ" | "PD" | "PV"     # 明细状态，PD/PV=处理中
ReviewBatchResult = "全部通过" | "部分通过" | "全部拒付"
```

---

## 二、案件列表页

接口 `GET /api/claims` `GET /api/reviews/pending` 返回的案件摘要。

### Claim（列表项）

```python
class Claim:
    claim_id: str               # 案件主键
    claim_no: str               # 案件编号
    source_claim_no: str | None # 来源整单号
    applicant: ApplicantSummary # 申请人
    process_status: ProcessStatus
    decision_summary: DecisionSummary
    payment_status: PaymentStatus
    appeal_count: int = 0       # 已补件次数
    latest_submission: SubmissionSummary | None
    submission_history: list[SubmissionHistoryItem]  # 仅详情页有

class ApplicantSummary:
    applicant_id: str | None
    applicant_name: str
    contact_phone: str | None
    member_type: str | None

class SubmissionSummary:
    submission_id: str
    submission_no: int          # 第几次提交，从 1 递增
    created_at: datetime
    line_count: int             # 明细条数
    overall_score: float | None # 综合风险分数
    overall_level: RiskLevel | None
    summary: str | None         # 风险一句话说明
    decision_summary: DecisionSummary | None
```

---

## 三、案件详情页 / 审核页

接口 `GET /api/claims/{claim_id}` 返回完整数据。

### Claim（详情版，在列表版基础上追加）

```python
# 列表字段同上，额外包含:
    submission_history: list[SubmissionHistoryItem]
    # latest_submission 升级为完整 Submission（含明细列表 + 风险结果）

class SubmissionHistoryItem(SubmissionSummary):
    process_status_at_submission: ProcessStatus | None
    review_result: ReviewBatchResult | None
    review_reason: str | None
```

### Submission（详情页主视图）

```python
class Submission:
    submission_id: str
    claim_id: str
    submission_no: int
    created_at: datetime
    line_count: int
    overall_score: float | None
    overall_level: RiskLevel | None
    decision_summary: DecisionSummary | None
    summary: str | None
    lines: list[ClaimLine]              # 明细列表
    risk_result: RiskResult | None      # 提交级综合风险结果
```

### ClaimLine（明细）

```python
class ClaimLine:
    line_id: str               # 明细主键
    sub_amt: float             # 申报金额
    line_status: LineStatus    # 裁决状态
    line_status_text: str | None  # 中文说明

    # 业务字段
    invoice_id: str | None
    invoice_no: str | None
    diag_code: str | None       # 诊断编码
    diag_desc: str | None       # 诊断描述
    prov_code: str | None       # 医疗机构编码
    prov_name: str | None       # 医疗机构名称
    prov_level: str | None      # 医院等级
    ben_type: str | None        # 责任类型
    incur_date_from: str | None # 费用发生开始
    incur_date_to: str | None   # 费用发生结束
    owner_pay_amt: float | None
    social_pay_amt: float | None
    third_party_pay_amt: float | None
    rule_codes: list[str]       # 规则码

    # 风险标记
    is_focus_line: bool = False
    focus_reason: str | None
    line_risk_result: LineRiskResult | None
```

### 风险结果结构

```python
class RiskResult:
    overall_score: float
    overall_level: RiskLevel
    review_priority: ReviewPriority
    summary: str                          # 一句话综合解释
    model_results: list[ModelResult]      # 各算法独立结论
    hit_rules: list[HitRule]              # 命中的规则
    focus_lines: list[FocusLine]          # 重点关注明细

class LineRiskResult:
    line_score: float
    line_level: RiskLevel
    reason_summary: str
    hit_rules: list[HitRule]
    classifier_score: float | None        # 模型侧轻度暴露
    classifier_level: RiskLevel | None

class HitRule:
    rule_code: str
    rule_name: str
    severity: str | None          # 提示/关注/高风险
    target_level: str | None      # claim | line
    matched_line_ids: list[str]
    message: str | None

class FocusLine:
    line_id: str                  # 对应 ClaimLine.line_id
    reason: str
    score: float | None
    related_rule_codes: list[str]

class ModelResult:
    model_code: str
    model_name: str
    model_version: str | None
    result_type: str              # 规则型 | 分类模型 | 异常检测 | 重复相似检测
    target_level: str | None
    score: float | None
    risk_level: RiskLevel | None
    confidence: float | None      # 0~1
    summary: str | None
    result_time: str | None
```

### ReviewBatch（审核记录）

```python
class ReviewBatch:
    review_id: str
    claim_id: str
    submission_id: str
    reviewer_id: str
    reviewer_name: str | None
    review_result: ReviewBatchResult
    review_reason: str | None
    review_time: datetime
    evidence: ReviewEvidence | None
    line_reviews: list[ReviewLineDecision]

class ReviewLineDecision:
    line_id: str
    line_decision: LineDecision        # "AC" | "RJ"
    reject_reason: str | None          # RJ 时必填
    evidence_note: str | None

class ReviewEvidence:
    referenced_rule_codes: list[str]
    referenced_line_ids: list[str]
    note: str | None
```

---

## 四、案件录入页（创建）

接口 `POST /api/claims`

```python
class CreateClaimRequest:
    operator_id: str
    applicant: ApplicantSummary        # applicant_id 可空，系统生成
    claim_info: ClaimInfoInput | None
    lines: list[ClaimLineCreate]       # 至少 1 条

class ClaimInfoInput:
    source_claim_no: str | None
    incident_desc: str | None

class ClaimLineCreate:
    sub_amt: float                     # 必填，申报金额
    invoice_id: str | None
    invoice_no: str | None
    diag_code: str | None
    diag_desc: str | None
    prov_code: str | None
    prov_name: str | None
    prov_level: str | None
    ben_type: str | None
    incur_date_from: str | None
    incur_date_to: str | None
    owner_pay_amt: float | None
    social_pay_amt: float | None
    third_party_pay_amt: float | None
    rule_codes: list[str]
```

---

## 五、补件页

接口 `POST /api/claims/{claim_id}/resubmissions`

```python
class ResubmitClaimRequest:
    operator_id: str
    lines: list[ClaimLineCreate]       # 至少 1 条
    resubmission_reason: str | None
```

---

## 六、审核页（提交裁决）

接口 `POST /api/reviews`

```python
class SubmitReviewRequest:
    claim_id: str
    submission_id: str
    reviewer_id: str
    line_reviews: list[ReviewLineDecision]   # 至少 1 条
    review_note: str | None
    evidence: ReviewEvidence | None
```

`ReviewLineDecision` 和 `ReviewEvidence` 的定义见上方"审核记录"一节。

---

## 七、其他接口返回

### 支付结果

```python
class PaymentInfo:
    claim_id: str
    payment_status: PaymentStatus
    payment_amount: float | None
    payment_reference: str | None
    processed_at: str | None
    failure_reason: str | None
```

### 通知记录

```python
class NotificationRecord:
    notification_id: str
    channel: str              # 短信/邮件/站内消息
    status: str               # 待发送/发送成功/发送失败
    content_summary: str | None
    created_at: str
    sent_at: str | None
```
