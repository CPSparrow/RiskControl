# Progress Log

## Session: 2026-04-27 — Types-First 开发

### Phase 6: Types 层
- 创建 `backend/types/` 11 个文件（enums, claim, claim_line, submission, review, risk, risk_input, payment, notification）
- 13 个 StrEnum + 5 个核心实体 + 5 个风险结果 + 2 个风控输入 + ClaimLineCreate
- 清理冗余 `source_line_no` 字段
- Commit: `7db465c` `b2ba922`

### Phase 7: Config / Repo / Service
- Config：`backend/config/settings.py`（max_appeal_count=2）
- Repo：7 个 Protocol 抽象接口（ClaimRepo, SubmissionRepo, ClaimLineRepo, ReviewRepo, PaymentRepo, NotificationRepo, DashboardRepo）
- Service：6 个业务模块（1747 行总计）
  - claim.py：create / resubmit / detail / list
  - review.py：submit_review（含状态机）+ 支付 + 通知
  - risk.py：RiskEvalPort + 实体→风控输入适配器
  - payment.py / notification.py / stats.py
- Commit: `b2ba922`

### Phase 8: 单元测试
- `tests/service/` 5 个测试文件，21 个用例
- 纯函数（状态机、裁决汇总）零 mock 直接测
- 集成测试（submit_review、create_claim）用 Mock 注入 Protocol
- 发现并修复 3 类 bug：
  - `>=` → `>`（终结条件）
  - `resubmit_claim` 中 appeal_count / submission_no 混淆
  - mock 参数和状态链问题
- Commits: `32a180e` `02db365` `258f567`

### Phase 9: 前端对接准备
- 补齐 Input 类型：CreateClaimRequest, ResubmitClaimRequest, SubmitReviewRequest, ClaimInfoInput
- `export_schema.py`：从 Pydantic 模型实时生成 JSON Schema
- `docs/frontend-types.md`：类型名清单 + API 路径约定 `/api/v1/`
- Commits: `122648b` `cda2475` `77cfd62`

### Files Created/Modified
```
backend/types/     11 files (enums, claim, claim_line, submission, review, risk, risk_input, payment, notification)
backend/config/     2 files (settings)
backend/repo/       2 files (interfaces)
backend/service/    7 files (claim, review, risk, payment, notification, stats)
tests/service/      5 files (test_review, test_claim, test_payment, test_risk, test_notification)
export_schema.py    1 file
docs/frontend-types.md
plan/task_plan.md, findings.md, progress.md  (rewritten)
```

## Next
- Phase 10：微调 Claim 相关类型设计细节
- 当前分支：`develop/type-and-service`
