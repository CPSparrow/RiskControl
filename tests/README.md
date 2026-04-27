# 单元测试

## 环境准备

```bash
# 安装测试依赖
pip install pytest

# 或通过项目依赖管理器安装
uv pip install pytest
```

## 运行测试

```bash
# 项目根目录下执行

# 运行全部测试
pytest tests/ -v

# 只运行审核模块
pytest tests/service/test_review.py -v

# 只运行纯函数测试（状态机 + 裁决汇总）
pytest tests/service/test_review.py -v -k "DriveStateMachine or AggregateResult"

# 只运行集成测试
pytest tests/service/test_review.py -v -k "SubmitReview"

# 遇到首个失败即停止
pytest tests/ -x

# 显示 print 和详细追溯
pytest tests/ -v -s --tb=long
```
