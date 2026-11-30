## 日志规范
- action 用 `模块.动作` 格式：order.create、user.update
- 每条业务日志必须带业务主键和 userId
- 禁止记录密码、token、完整手机号
- 循环内禁止打日志，改为聚合后打一条
- 排障用的细节一律用 debug 级