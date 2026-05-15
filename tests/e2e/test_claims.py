"""E2E 测试 — 案件管理

POST   /api/claims           创建案件
GET    /api/claims           案件列表
GET    /api/claims/{id}      案件详情
POST   /api/claims/{id}/resubmissions  补件
GET    /api/claims/{id}/payment       支付状态
GET    /api/claims/{id}/notifications 通知记录
"""

from _helpers import BASE, curl, fail, login, ok, print_json


def test_create_claim():
    """创建案件——返回完整案件信息含 risk 评估。"""
    token = login()
    status, resp, _ = curl("POST", "/api/claims", cookie=token, data={
        "applicant_name": "测试申请人-张三",
        "contact_phone": "13800000001",
        "member_type": "职工",
        "source_claim_no": "CL20260511001",
        "lines": [
            {"sub_amt": 1500.0, "diag_code": "J00", "diag_desc": "普通感冒"},
            {"sub_amt": 3200.0, "diag_code": "J01", "diag_desc": "支气管炎"},
        ],
    })
    ok(status, resp, "创建案件")
    data = resp["data"]
    assert data["claim_no"], "缺少 claim_no"
    assert data["process_status"] == "待审核"
    assert data["latest_submission"], "缺少 latest_submission"
    sub = data["latest_submission"]
    assert sub["line_count"] == 2
    assert sub["overall_level"] == "低"  # NullRiskPort 返回 LOW
    assert sub["submission_no"] == 1

    print(f"创建案件: claim_id={data['claim_id']}  status={data['process_status']}")
    return data["claim_id"], token


def test_list_claims():
    """案件列表——分页查询、筛选。"""
    token = login()
    status, resp, _ = curl("GET", "/api/claims", cookie=token)
    ok(status, resp, "列出案件")
    data = resp["data"]
    assert "items" in data
    assert "page" in data
    assert data["page"]["page"] == 1
    print(f"案件总数: {data['page']['total']}, 当前页: {len(data['items'])}")

    # 按状态筛选
    status, resp, _ = curl(
        "GET", "/api/claims", cookie=token,
        params={"process_status": "待审核"},
    )
    ok(status, resp, "按状态筛选")
    for item in resp["data"]["items"]:
        assert item["process_status"] == "待审核", f"筛选结果含非目标状态: {item}"


def test_claim_detail():
    """案件详情——含提交历史和明细。"""
    claim_id, token = test_create_claim()

    status, resp, _ = curl("GET", f"/api/claims/{claim_id}", cookie=token)
    ok(status, resp, "案件详情")
    data = resp["data"]
    assert data["submission_history"], "缺少提交历史"
    assert len(data["submission_history"]) == 1
    assert data["submission_history"][0]["submission_no"] == 1
    print(f"详情: {data['applicant']['applicant_name']} | 提交历史 {len(data['submission_history'])} 条")


def test_claim_not_found():
    """不存在的案件返回 404。"""
    token = login()
    status, resp, _ = curl("GET", "/api/claims/nonexistent_claim", cookie=token)
    fail(status, resp, 404, "不存在的案件")


def test_payment_status_not_paid():
    """未审核案件支付状态为不适用。"""
    claim_id, token = test_create_claim()
    status, resp, _ = curl("GET", f"/api/claims/{claim_id}/payment", cookie=token)
    # 未审核/未支付时支付记录不存在
    assert status == 404, f"未支付应返回 404, 实际 {status}: {resp}"


def test_notifications_empty():
    """新创建案件无通知记录。"""
    claim_id, token = test_create_claim()
    status, resp, _ = curl("GET", f"/api/claims/{claim_id}/notifications", cookie=token)
    ok(status, resp, "通知列表")
    assert resp["data"]["items"] == [], "应有空列表"


def test_resubmit_not_in_pending_resubmission():
    """非待补件状态不可补件。"""
    claim_id, token = test_create_claim()
    status, resp, _ = curl(
        "POST", f"/api/claims/{claim_id}/resubmissions", cookie=token,
        data={"lines": [{"sub_amt": 100.0}]},
    )
    assert status == 422, f"应拒绝补件, 实际 {status}: {resp}"
    assert resp["code"] == 422


def test_create_claim_empty_lines():
    """空明细应拒绝。"""
    token = login()
    status, resp, _ = curl("POST", "/api/claims", cookie=token, data={
        "applicant_name": "测试",
        "lines": [],
    })
    fail(status, resp, 422, "空明细")


if __name__ == "__main__":
    import sys

    failed = 0
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            try:
                fn()
                print(f"✓ {name}")
            except AssertionError as e:
                print(f"✗ {name}: {e}")
                failed += 1
            except Exception as e:
                print(f"✗ {name}: {type(e).__name__}: {e}")
                failed += 1
    print(f"\n{'✓ 全部通过' if failed == 0 else f'✗ {failed} 个失败'}")
    sys.exit(failed)
