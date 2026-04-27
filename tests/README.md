# 单元测试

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

# 适合 CI 的输出
pytest tests/ --junitxml=test-report.xml

# 输出为 html
 pytest tests/ --html=test-report.html
```
