# Task Plan: 健康保险理赔风控系统

## Goal
采用 Types-First 开发范式，按六层护盾架构从 Types 层开始逐步构建后端代码，Service 层为核心业务流转。

## Current Phase
Phase 9 — Service 层完成 + 单元测试覆盖，准备微调 Claim 类型设计细节。

## Phases

### Phase 1-5: 需求分析与系统设计 (2026-03)
- [x] 需求分析、总体设计、API 设计、OpenAPI 主干版
- [x] 基于真实数据的设计调整（整单容器 + 明细裁决）
- [x] 多 agent 设计评审与 API 契约收口
- **Status:** complete

### Phase 6: Types 层搭建 (2026-04-27)
- [x] 核心枚举（13 个 StrEnum）
- [x] 5 个核心实体：Claim, Submission, ClaimLine, ReviewBatch, ReviewLineDecision
- [x] 风险结构：RiskResult, LineRiskResult, HitRule, FocusLine, ModelResult
- [x] 风控输入：ClaimRiskInput, ClaimLineRiskInput（字段白名单类型化，防泄漏）
- [x] 创建辅助：ClaimLineCreate
- [x] 清理冗余字段（删除 source_line_no）
- **Status:** complete

### Phase 7: Config / Repo / Service (2026-04-27)
- [x] Config：Settings（max_appeal_count=2）
- [x] Repo：7 个 Protocol 抽象接口
- [x] Service：6 个业务模块（claim, review, risk, payment, notification, stats）
- [x] 状态机核心逻辑（_drive_state_machine）
- **Status:** complete

### Phase 8: 单元测试 + 修复 (2026-04-27)
- [x] 21 个测试用例覆盖全部 Service 模块核心链路
- [x] 修复 >= 应为 >（两次补件后第三次拒付才终结）
- [x] 修复 resubmit_claim 混淆 appeal_count 和 submission_no
- [x] 修复 mock 参数和状态链
- **Status:** complete

### Phase 9: 前端对接准备 (2026-04-27)
- [x] 补齐 Input 类型：CreateClaimRequest, ResubmitClaimRequest, SubmitReviewRequest
- [x] 导出脚本：export_schema.py（JSON Schema）
- [x] 前端速查文档：docs/frontend-types.md（类型清单 + API 路径约定）
- **Status:** complete

### Phase 10: Claim 类型微调 ← NEXT
- [ ] 评估 Claim 中可选字段的合理性和必填性
- [ ] 确认 applicant、claim_info 在创建流程中的实际对齐情况
- [ ] 统一 Claim 在不同场景（列表/详情/创建响应）的字段集

## Key Decisions
| Decision | Rationale |
|----------|-----------|
| Types-First 而非 OpenAPI-First | 符合 develop_guide 分层顺序，Pydantic 更直观 |
| 最小化起步 | 先写实体 + 枚举 + 风险结构，不碰 API 外壳 |
| 按领域分组文件 | 与 API 分组自然对应，避免单文件膨胀 |
| 风控输入独立类型 | 字段白名单由类型系统强制执行，防泄漏 |
| 异步任务池仅占位 | RiskEvalStatus 枚举预留但当前不同步实现 |
| Service 纯函数式 | 无类/无状态，依赖通过参数注入 Protocol |

## Notes
- 当前为教学演示型系统，单线程模式。
- 代码在 `develop/type-and-service` 分支。
- 前端组可通过 `docs/frontend-types.md` 获取类型清单，通过 `python export_schema.py` 获取完整 JSON Schema。
