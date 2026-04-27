"""将 Types 层所有对外类型导出为 JSON Schema。

运行方式:
    python export_schema.py              # 输出到 docs/schema.json
    python export_schema.py --stdout     # 打印到终端
"""

import json
import sys
from pathlib import Path

from backend.types import (
    ApplicantSummary,
    Claim,
    ClaimInfoInput,
    ClaimLine,
    ClaimLineCreate,
    ClaimLineRiskInput,
    ClaimRiskInput,
    CreateClaimRequest,
    FocusLine,
    HitRule,
    LineRiskResult,
    ModelResult,
    NotificationRecord,
    PaymentInfo,
    ResubmitClaimRequest,
    ReviewBatch,
    ReviewEvidence,
    ReviewLineDecision,
    RiskResult,
    Submission,
    SubmissionHistoryItem,
    SubmissionSummary,
    SubmitReviewRequest,
)

# ── 实体类型（GET 响应数据）──────────────────────────────
entities: dict[str, dict] = {}
for name, cls in [
    ("Claim", Claim),
    ("ApplicantSummary", ApplicantSummary),
    ("ClaimLine", ClaimLine),
    ("Submission", Submission),
    ("SubmissionSummary", SubmissionSummary),
    ("SubmissionHistoryItem", SubmissionHistoryItem),
    ("ReviewBatch", ReviewBatch),
    ("ReviewLineDecision", ReviewLineDecision),
    ("ReviewEvidence", ReviewEvidence),
    ("PaymentInfo", PaymentInfo),
    ("NotificationRecord", NotificationRecord),
]:
    entities[name] = cls.model_json_schema()

# ── 请求类型（POST 请求体）────────────────────────────────
requests: dict[str, dict] = {}
for name, cls in [
    ("CreateClaimRequest", CreateClaimRequest),
    ("ResubmitClaimRequest", ResubmitClaimRequest),
    ("SubmitReviewRequest", SubmitReviewRequest),
]:
    requests[name] = cls.model_json_schema()

# ── 风险类型 ─────────────────────────────────────────────
risk_types: dict[str, dict] = {}
for name, cls in [
    ("RiskResult", RiskResult),
    ("LineRiskResult", LineRiskResult),
    ("HitRule", HitRule),
    ("FocusLine", FocusLine),
    ("ModelResult", ModelResult),
    ("ClaimRiskInput", ClaimRiskInput),
    ("ClaimLineRiskInput", ClaimLineRiskInput),
]:
    risk_types[name] = cls.model_json_schema()

# ── 输入类型（创建/补件时使用的辅助结构）──────────────────
inputs: dict[str, dict] = {}
for name, cls in [
    ("ClaimLineCreate", ClaimLineCreate),
    ("ClaimInfoInput", ClaimInfoInput),
]:
    inputs[name] = cls.model_json_schema()

schema = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "title": "健康保险理赔风控系统 — 前端数据契约",
    "entities": entities,
    "requests": requests,
    "risk": risk_types,
    "inputs": inputs,
}

output = json.dumps(schema, ensure_ascii=False, indent=2)

if "--stdout" in sys.argv:
    print(output)
else:
    out_path = Path(__file__).parent / "docs" / "schema.json"
    out_path.write_text(output, encoding="utf-8")
    print(f"写入 {out_path}  ({len(output)} 字符)")
