"""E2E 测试 — 认证流程

测试登录、Cookie 种下、受保护资源访问。
使用 curl 子进程，不依赖第三方 HTTP 库。
"""

import json
import subprocess
import sys

BASE = "http://localhost:12354"


def _curl(method: str, path: str, *, data: dict | None = None, cookie: str | None = None) -> tuple[int, dict, dict]:
    """执行 curl 请求，返回 (status_code, response_json, headers_dict)。"""
    cmd = ["curl", "-s", "-i", "-X", method, f"{BASE}{path}"]
    if data is not None:
        cmd += ["-H", "Content-Type: application/json", "-d", json.dumps(data)]
    if cookie:
        cmd += ["-H", f"Cookie: session_token={cookie}"]

    result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)

    # 解析 curl -i 输出：HTTP 头 + 空行 + body
    parts = result.stdout.split("\n\n", 1)
    header_block = parts[0] if len(parts) > 1 else result.stdout
    body = parts[1] if len(parts) > 1 else ""

    # 解析状态码
    status_line = header_block.split("\n")[0]
    status_code = int(status_line.split()[1])

    # 解析 headers
    headers = {}
    for line in header_block.split("\n")[1:]:
        if ":" in line:
            key, val = line.split(":", 1)
            headers[key.strip().lower()] = val.strip()

    try:
        resp_json = json.loads(body)
    except json.JSONDecodeError:
        resp_json = {"_raw": body}

    return status_code, resp_json, headers


def test_login_success():
    """管理员登录成功，返回账户信息 + Set-Cookie。"""
    status, resp, headers = _curl("POST", "/api/auth/login", data={
        "username": "admin",
        "password": "admin123",
    })
    assert status == 200, f"登录失败: {resp}"
    assert resp["code"] == 0
    assert resp["data"]["username"] == "admin"
    assert resp["data"]["role"] == "manager"
    assert "set-cookie" in headers, "未种下 session cookie"
    print("✓ test_login_success")


def test_login_wrong_password():
    """错误密码返回 401。"""
    status, resp, _ = _curl("POST", "/api/auth/login", data={
        "username": "admin",
        "password": "wrong",
    })
    assert status == 401, f"应返回 401 但返回 {status}"
    assert resp["code"] == 401
    print("✓ test_login_wrong_password")


def test_protected_endpoint_without_cookie():
    """无 Cookie 访问受保护接口返回 401。"""
    status, resp, _ = _curl("GET", "/api/claims")
    assert status == 401, f"应返回 401 但返回 {status}"
    print("✓ test_protected_endpoint_without_cookie")


def test_protected_endpoint_with_cookie():
    """携带有效 Cookie 可访问受保护接口。"""
    # 先登录获取 token
    _, _, headers = _curl("POST", "/api/auth/login", data={
        "username": "admin",
        "password": "admin123",
    })
    cookie_val = headers.get("set-cookie", "")
    # 提取 token 值（格式: session_token=xxx; Path=/; ...）
    token = cookie_val.split(";")[0].replace("session_token=", "")

    status, resp, _ = _curl("GET", "/api/claims", cookie=token)
    assert status == 200, f"受保护接口失败: {resp}"
    assert resp["code"] == 0
    print("✓ test_protected_endpoint_with_cookie")


if __name__ == "__main__":
    failed = 0
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            try:
                fn()
            except AssertionError as e:
                print(f"✗ {name}: {e}")
                failed += 1
            except Exception as e:
                print(f"✗ {name}: {type(e).__name__}: {e}")
                failed += 1
    print(f"\n{'✓ 全部通过' if failed == 0 else f'✗ {failed} 个失败'}")
    sys.exit(failed)
