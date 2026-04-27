# Findings & Decisions

## Architecture
- 六层护盾架构：Types → Config → Repo → Service → Runtime → UI
- 依赖只向前，Types 为根层（无依赖）
- 代码组织：`backend/types/`, `backend/config/`, `backend/repo/`, `backend/service/`
- 测试组织：`tests/service/`

## Type Design Decisions

### 实体层级
```
Claim (主容器)
  └─ Submission (版本) ← 内嵌 RiskResult
       └─ ClaimLine (明细) ← 内嵌 LineRiskResult
            └─ ReviewBatch (审核批次) ← 内嵌 ReviewLineDecision[]
```

### 风控字段防泄漏
- `ClaimLineRiskInput` 仅包含算法文档 §4 白名单字段
- `APP_AMT`, `PAY_AMT_USD`, `RECHARGE_AMT` 等结案后字段不存在于此类型中
- 由类型系统强制隔离，而非文档约定

### 状态设计
- `process_status`：流程走到哪一步（待审核→已通过/待补件→已完成/已终结）
- `decision_summary`：由明细裁决自动汇总（未决→全部通过/部分通过/全部拒付）
- `appeal_count`：仅由状态机 `_drive_state_machine` 管理
- 终结条件：`appeal_count > max_appeal_count(2)` 即三次拒付后终结

## Bug Fixes (2026-04-27)
| Issue | Root Cause | Fix |
|-------|-----------|-----|
| 第二次拒付就终结 | `>=` 应为 `>` | 第三次拒付才终结 |
| appeal_count 混淆 | resubmit 中用 appeal_count 推导 submission_no | 改为从 repo 查已有提交数 |
| 测试 mock 参数不匹配 | _mock_repos 返回了函数不接受的参数 | 拆分为按需组合的 builder |

## Frontend Handoff
- `docs/frontend-types.md`：类型名清单 + API 路径约定
- `export_schema.py`：自动生成 JSON Schema（实时读取 Pydantic 模型）
- API 前缀：`/api/v1/`

## Resources
- `docs/project/`：设计文档（需求/总体/API/后端/算法/前端）
- `docs/agent_guide/develop_guide.md`：六层护盾架构规范
- `docs/agent_guide/code_style.md`：代码优雅评判框架
- `docs/frontend-types.md`：前端类型速查
