# 健康保险理赔风控系统 API 接口文档

## 1. 文档定位

这份文档是前后端共用的接口契约文档，重点讲清楚接口分组、关键字段、统一返回结构和风险结果结构。当前采用简洁契约型写法，不展开成超长 OpenAPI。

同时，项目已经补出机器可读契约文件：`docs/project/06-API接口文档.openapi.yaml`，用于前后端联调和后续继续细化。

## 2. 接口设计原则

- 接口优先围绕业务对象设计，不围绕数据库表名设计。
- 案件接口返回整单信息时，必须附带必要的明细摘要。
- 风险接口返回的不是单一分数，而是综合结果和多算法结果。
- 审核接口在案件容器下工作，但真正提交的是明细裁决结果。
- 状态和字段解释统一从元数据接口获取，避免前端自己硬编码。

## 3. 统一响应结构

所有接口统一返回：

```json
{
  "code": 0,
  "message": "success",
  "data": {},
  "request_id": "req_20260330_0001"
}
```

说明：

- `code=0` 表示成功；
- 非 `0` 表示业务失败；
- `request_id` 用于排查问题。

## 4. 关键枚举

### 4.1 案件流程状态 `process_status`

- `待审核`
- `待补件`
- `已通过`
- `已完成`
- `已终结`

### 4.2 案件结果摘要 `decision_summary`

- `未决`
- `全部通过`
- `部分通过`
- `全部拒付`

说明：该字段由当前提交下全部明细裁决结果自动汇总，不是审核人员手工直接选择。

### 4.3 支付状态 `payment_status`

- `不适用`
- `支付中`
- `已支付`
- `支付失败`

### 4.4 明细状态 `CL_LINE_STATUS`

API 对外统一字段名使用 `line_status`，其来源于真实数据字段 `CL_LINE_STATUS`。

- `AC`：通过
- `RJ`：拒付/拒赔
- `PD`：处理中
- `PV`：处理中

## 5. 接口分组

### 5.1 元数据接口

| 接口 | 方法 | 用途 |
|------|------|------|
| `/api/meta/roles` | GET | 获取角色列表 |
| `/api/meta/enums` | GET | 获取状态枚举、风险等级等 |
| `/api/meta/fields` | GET | 获取关键字段中文解释 |

### 5.2 案件接口

| 接口 | 方法 | 用途 |
|------|------|------|
| `/api/claims` | POST | 创建案件和首次提交 |
| `/api/claims` | GET | 分页查询案件列表 |
| `/api/claims/{claim_id}` | GET | 获取案件详情 |
| `/api/claims/{claim_id}/resubmissions` | POST | 对待补件案件重提 |
| `/api/claims/{claim_id}/payment` | GET | 获取支付结果 |
| `/api/claims/{claim_id}/notifications` | GET | 获取通知记录 |

### 5.3 审核接口

| 接口 | 方法 | 用途 |
|------|------|------|
| `/api/reviews/pending` | GET | 获取待审核案件列表 |
| `/api/reviews` | POST | 提交明细裁决结果 |
| `/api/claims/{claim_id}/reviews` | GET | 获取审核历史 |

### 5.4 统计接口

| 接口 | 方法 | 用途 |
|------|------|------|
| `/api/dashboard/summary` | GET | 获取指标卡片 |
| `/api/dashboard/process-status-distribution` | GET | 获取案件流程状态分布 |
| `/api/dashboard/line-status-distribution` | GET | 获取明细状态分布 |
| `/api/dashboard/risk-level-distribution` | GET | 获取风险等级分布 |
| `/api/dashboard/payment-status-distribution` | GET | 获取支付状态分布 |

### 5.5 风险接口

| 接口 | 方法 | 用途 |
|------|------|------|
| `/api/risk/evaluate` | POST | 后端调用算法模块，获取风险结果 |

## 6. 关键接口说明

### 6.1 `POST /api/claims`

请求体至少包含：

- 申请人信息
- 案件基础信息
- 明细数组 `lines`
- 操作人 `operator_id`

返回至少包含：

- `claim_id`
- `process_status`
- `decision_summary`
- `payment_status`
- 最新提交摘要

### 6.2 `GET /api/claims/{claim_id}`

返回至少包含：

- 案件主数据
- 申请人信息
- 最新提交摘要
- 历史提交摘要列表 `submission_history`
- 明细列表
- 风险结果
- 审核历史
- 当前可执行动作

### 6.3 `POST /api/reviews`

请求体至少包含：

- `claim_id`
- `submission_id`
- `reviewer_id`
- `line_reviews`
- `review_note`

其中 `line_reviews` 至少需要能表达：

- 哪一条明细被裁决
- 裁决结果是 `AC` 还是 `RJ`
- 被拒付时的理由说明

也就是说，审核接口不再是“对整单点一次通过或拒绝”，而是“在案件容器下提交本次对多条明细的裁决结果”。系统再自动汇总 `decision_summary`、`process_status` 和支付处理范围。

### 6.4 `POST /api/risk/evaluate`

输入为整单及其明细，输出为统一风险结果结构。

## 7. 风险结果统一结构

风险结果建议固定成下面这组字段：

```json
{
  "overall_score": 82,
  "overall_level": "高",
  "review_priority": "优先复核",
  "summary": "规则命中较多，且部分明细金额异常",
  "model_results": [],
  "hit_rules": [],
  "focus_lines": []
}
```

字段含义：

- `overall_score`：综合分数
- `overall_level`：综合风险等级
- `review_priority`：复核优先级
- `summary`：一句话解释
- `model_results`：不同算法各自的结果列表
- `hit_rules`：命中的规则列表
- `focus_lines`：重点关注明细列表

### 7.1 风险结果挂载方式

- `Submission` 直接内嵌综合风险结果 `risk_result`
- `ClaimLine` 直接内嵌行级风险结果 `line_risk_result`

这样前端详情页和审核页可以直接消费，不需要再额外通过风险结果 ID 进行二次查询。

### 7.2 `model_results` 结构建议

每一项至少包含：

- `model_code`
- `model_name`
- `result_type`
- `score`
- `risk_level`
- `confidence`

### 7.3 行级风险结果结构建议

第一版采用“轻量模型版”半暴露策略。每条 `ClaimLine` 建议返回：

- `line_score`
- `line_level`
- `reason_summary`
- `hit_rules`
- `classifier_score`
- `classifier_level`

这意味着前端能展示明细风险解释，但不会直接暴露更深层的模型内部细节。

### 7.4 详情接口的版本结构

`GET /api/claims/{claim_id}` 第一版默认返回：

- `latest_submission`
- `submission_history`

也就是页面主视图只看当前最新版本，但同时给前端一份历史版本摘要列表，便于做补件追溯和版本切换入口。

### 7.5 看板 summary 固定指标

`GET /api/dashboard/summary` 第一版固定返回以下核心指标：

- `案件总数`
- `待审核案件数`
- `初次拒绝率`
- `总体通过率`
- `终结率`
- `支付成功率`

其余总量字段如待补件案件数、高风险案件数、支付失败案件数、重点明细数可作为补充字段继续返回。

## 8. 错误码原则

- `400`：参数错误
- `404`：资源不存在
- `409`：状态冲突
- `422`：业务校验失败
- `500`：系统异常

## 9. 当前结论

这份 API 文档第一版最重要的不是把每个字段写到极细，而是先把“统一对象”“统一状态”“统一风险结果结构”固定下来。
