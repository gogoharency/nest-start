# NestJS 后端开发规范

## 1. 项目说明

本项目使用 NestJS、TypeScript、TypeORM、MySQL、nestjs-pino、class-transformer、class-validator 和 Vitest。采用模块化架构，按业务领域组织代码。

先读[项目总则](../AGENTS.md)。禁止执行任何 Git 操作，包括只读命令。接口与架构选择参照[架构文档](../docs/architecture.md)。

## 2. 目录与模块组织

- `src/common/` 放跨业务公共基础设施，`src/config/` 放应用配置，`src/logger/` 放日志基础设施。
- `src/migrations/` 放数据库迁移，`src/types/` 放全局及公共类型，`src/utils/` 放公共工具函数。
- 其他目录按业务模块组织。根据需要包含 module、controller、service、entity、dto 等文件。简单业务保持简洁，复杂业务按职责拆分。

## 3. 模块职责

| 组件 | 职责 |
| --- | --- |
| Module | 注册模块和管理依赖 |
| Controller | HTTP 入口与参数接收 |
| Service | 核心业务、数据操作和事务编排 |
| Entity | 数据库结构与关系映射 |
| DTO | 描述输入、转换及校验规则 |
| Guard | 认证与访问控制 |
| Pipe | 参数转换及校验 |
| Interceptor | 公共请求及响应处理 |
| Filter | 统一异常处理 |
| Middleware | 请求前置处理 |

根据实际场景使用 NestJS 原生能力，避免在 Controller 中编写复杂业务逻辑。

## 4. TypeScript 与模块导入

- 遵循 NodeNext ESM 配置，TypeScript 相对路径运行时导入使用 `.js` 后缀。
- 纯类型依赖使用 `import type`。参与装饰器和依赖注入的运行时类型保留值导入。
- 全局类型沿用 [src/types/global.d.ts](src/types/global.d.ts)。优先使用明确的 DTO、Entity 和业务类型，不用宽泛类型绕开参数校验。

## 5. 依赖注入

- 使用 `providers` 注册当前模块的依赖，使用 `exports` 公开可复用的能力。使用方通过 `imports` 建立模块依赖，再通过构造函数注入。
- 跨模块优先复用已有 Service。不重复注册其他模块已提供的业务 Service，不手动实例化由 NestJS 管理的业务依赖。
- 避免循环依赖和不必要的全局模块。全局模块主要用于配置、日志等公共基础设施。

## 6. 配置管理

- 统一使用 `@nestjs/config`，按职责在 `src/config/` 维护配置。沿用 [ConfigModule 全局注册](src/app.module.ts)。
- 按场景注入 ConfigService 或命名配置，优先使用支持类型推导的读取方式。业务代码避免直接访问 `process.env`。
- 环境变量沿用 [validateEnv](src/env.validation.ts)。新增配置时检查注册、校验和使用位置，保持应用与迁移 CLI 的配置一致。
- 禁止在源码、日志和示例中暴露真实凭据。

## 7. DTO 与参数校验

- 使用 class-transformer、class-validator 和全局 ValidationPipe。在 HTTP 入口使用 class DTO 接收并校验 Query、Body 和 Params。
- 明确必填、可选和默认值。显式转换并校验数字、布尔值和数组，合理限制长度、数量、范围及格式。
- 排序字段及其他动态字段使用白名单。沿用全局白名单和未知字段处理策略。
- 公共分页参数优先复用 [PaginationDto](src/common/dto/pagination.dto.ts)。不直接信任客户端数据。

## 8. Controller 与 Service

### Controller

- 保持接口入口简洁。使用 DTO 接收参数，调用 Service 完成业务处理。
- 复用统一响应和异常处理机制，避免重复包装结果或编写通用 try/catch。
- 不直接承担数据库访问和复杂事务逻辑。

### Service

- 负责核心业务规则，按业务校验数据权限和资源归属。明确处理资源不存在、重复数据和业务冲突。
- 写入时显式映射允许修改的字段。多步骤业务按职责拆分，跨模块复用已有能力。
- 控制查询字段和返回范围，不直接向前端返回含敏感字段的 Entity。

## 9. TypeORM 与数据库

- 普通 CRUD 优先使用 Repository，复杂条件及关联查询按需使用 QueryBuilder。根据业务需要使用 DataSource 和 EntityManager。
- 通过 `TypeOrmModule.forFeature` 注册所需 Repository，确保实体已被数据源加载。修改实体或关系时核对运行时和迁移 CLI 的实体发现路径。
- 分页使用明确且稳定的排序。只查询必要字段，避免 N+1 和关联查询导致的分页错误。
- 使用参数绑定处理外部输入，按搜索语义转义特殊字符。
- 更新和删除必须限定数据范围。唯一性由数据库约束和业务异常处理共同保障。按业务选择软删除或物理删除。
- 复杂查询及实体加载参照[业务开发实践](../docs/development.md)。

## 10. 事务管理

- 多个数据库操作需要同时成功时，优先使用 `DataSource.transaction`。
- 事务内统一使用回调提供的 EntityManager 或该管理器取得的 Repository，不混入事务外的数据库操作。手动使用 QueryRunner 时在 finally 中释放连接。
- 缩短事务执行时间，避免在事务中执行耗时的外部请求。并发写入考虑数据库约束、锁及幂等性，按场景设计失败回滚和补偿。

## 11. 数据库迁移

- 应用运行时和迁移 CLI 均保持 `synchronize: false`。结构变更通过 `src/migrations/` 下的 Migration 管理。
- 优先使用 `npm run migration:generate -- src/migrations/<名称>`。审查实际 SQL 和数据影响，重点关注删列、重命名、唯一约束、外键及数据回填。
- 已在共享环境执行的迁移通过新增迁移修正。在隔离库中用 `npm run migration:run:dev` 验证升级及必要的回退能力。
- 破坏性修改先说明影响和实施方案。正式环境的迁移由发布流程负责。

## 12. HTTP 响应与异常处理

- [TransformInterceptor](src/common/interceptors/transform.interceptor.ts) 包装普通成功响应，[AllExceptionsFilter](src/common/filters/all-exceptions.filter.ts) 统一处理异常。
- 保留真实 HTTP 状态码。普通 JSON 使用 `{ code, message, data, requestId? }`，异常的 data 为 null。
- 可预期业务错误返回明确的状态码和错误信息，未知异常不得泄露堆栈、SQL 或其他内部细节。特殊响应按协议要求处理。

## 13. HTTP 缓存策略

- 普通业务接口默认 `Cache-Control: no-store`。全局响应拦截器保留接口显式声明的缓存头，普通 Controller 不重复设置默认值。
- 异常过滤器强制禁止缓存错误响应。公开且允许缓存的数据可按需求单独配置成功响应。
- 区分 HTTP 缓存和应用层缓存。变更策略时验证[缓存接口测试](test/cache-control.e2e-spec.ts)。

## 14. 日志规范

沿用现有 nestjs-pino 日志体系及用户制定的日志规则。

- action 用 `模块.动作` 格式：order.create、user.update
- 每条业务日志必须带业务主键和 userId
- 禁止记录密码、token、完整手机号
- 循环内禁止打日志，改为聚合后打一条
- 排障用的细节一律用 debug 级

优先使用结构化日志，保留请求标识，按场景选择日志级别。避免同一异常在多个层级重复记录，不新增无必要的 `console.log` 调试输出。复用已有日志模块及 TypeORM 日志集成。

## 15. 外部 HTTP 调用

优先复用 [HttpClientService](src/common/http/http-client.service.ts)。设置合理超时，校验外部响应，明确处理网络错误和服务异常。限制重试条件和次数，避免对具有副作用的写操作盲目重试。

## 16. 测试与交付

- 沿用 Vitest 和 Supertest。在本目录按任务范围执行 `npm run lint`、`npm test`、`npm run test:e2e` 和 `npm run build`。
- 单元测试覆盖主要业务规则和异常分支。HTTP 测试验证状态码及响应结构，按需覆盖非法输入、权限、冲突和边界条件。
- 数据库测试使用隔离环境。修改公共基础设施时验证受影响的功能，不为通过测试降低业务校验标准。
- 涉及数据库结构和配置变更时说明部署顺序和注意事项。其他交付要求遵循项目总则。
