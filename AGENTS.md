本文件适用于 `nest-start/`。项目使用 NestJS、TypeScript（原生 ESM）、TypeORM、MySQL、nestjs-pino 和 Vitest。

## Git 与改动范围

- 只允许在本地修改任务涉及的文件。禁止执行任何 Git 操作，包括 `git status`、`git diff`、`git add`、`git commit`、`git push`、`git reset`、`git checkout`、`git stash`、`git rebase` 和 `git merge`。
- 禁止创建或切换分支，禁止修改 `.git` 目录。由用户自行提交。
- 保留用户已有改动。优先复用现有模块、依赖和脚本。避免无关重构、全量格式化或顺手升级依赖。

## NestJS 模块与 TypeScript

- 沿用 `src/user/`、`src/roles/` 等按业务划分的结构。Controller 负责 HTTP 参数、校验入口和响应。Service 负责业务规则、资源权限和事务编排。Entity 描述数据库结构及关联。
- 普通 CRUD 可在 Service 内直接使用注入的 TypeORM Repository。复杂或重复查询放在所属业务模块内复用。跨模块调用通过模块显式导出的 Service 进行。
- `src/common/` 放跨业务共用的基础设施。异常处理和外部 HTTP 调用分别复用现有 `AllExceptionsFilter` 和 `HttpClientService`。日志接入沿用 `src/logger/`。
- 保持 NodeNext ESM 约定。TypeScript 源码中的相对运行时导入使用编译后的 `.js` 扩展名。纯类型依赖用 `import type`。参与 Nest 注入或装饰器元数据的运行时依赖保留值导入。
- 外部数据先做运行时校验再收窄类型。禁止用 `any`、强制断言或关闭类型检查掩盖新增的类型错误。

## HTTP 接口与权限

- 在 Controller 入口校验 `params`、`query` 和 `body`。使用 class-transformer、class-validator 和全局 ValidationPipe 校验 class DTO，显式处理可选字段、边界值和类型转换。列表参数限制页大小，允许排序的字段使用白名单。
- 写入时显式映射允许更新的字段。响应使用 DTO 或显式字段映射，禁止直接返回可能含密码、密钥或内部字段的 Entity。
- 受保护路由使用项目的认证与授权机制。用户身份取自已验证的请求上下文。查询、更新或删除私有记录时，在数据访问条件中一并限制资源归属。
- 沿用现有 HTTP 状态码和全局异常响应结构 `statusCode`、`message`、`requestId`。可预期错误返回有业务含义的状态码。未知异常交给全局异常过滤器处理，5xx 响应禁止暴露堆栈、SQL 或内部错误详情。
- 外部 HTTP 调用设置超时。重试只用于可安全重复的操作，明确重试条件和上限。

## TypeORM 与 MySQL

- 业务模块通过 `TypeOrmModule.forFeature(...)` 注册实体。改动实体、关系或数据源配置时，同时核对 Nest 运行时注册和迁移 CLI 的实体发现路径。
- 查询只加载业务所需的字段与关系。列表使用有上限的分页和稳定排序。避免逐条加载关联造成 N+1。QueryBuilder 和原生 SQL 对外部输入使用参数绑定。
- 更新和删除必须有明确条件。按业务语义处理未命中记录。唯一性依赖数据库约束，写入时处理并发冲突。针对重复提交可能产生副作用的接口，明确幂等行为。
- 多条写入需要同时成功时使用事务。事务内的数据库操作统一使用回调提供的 `EntityManager` 或由它取得的 Repository。手动使用 `QueryRunner` 时，在 `finally` 中释放连接。
- 缩短事务和锁的持有时间。第三方 HTTP 调用等耗时操作尽量放在事务外。跨系统副作用根据业务语义明确失败后的重试或补偿方式。

## 迁移与配置

- 应用运行时和迁移 CLI 均保持 `synchronize: false`。表、列、索引和约束变更通过 `src/migrations/` 下的迁移交付。已在共享环境执行的迁移通过新增迁移修正。
- 在 `nest-start/` 下使用现有的 `npm run migration:generate -- src/migrations/<名称>` 生成迁移。逐条审查生成的 SQL，重点检查删列、列重命名、非空约束、默认值、外键和索引变更。
- 使用隔离的 MySQL 库运行 `npm run migration:run:dev`，验证已有数据能升级。确认构建后实体和迁移可由 `dist/data-source.js` 加载。正式环境使用项目的 `migration:run:prod` 脚本，由发布流程执行。
- 对删列、大表变更和数据回填说明执行顺序及恢复方案。MySQL 的 `ALTER TABLE` 等 DDL 可能隐式提交。验证 `down` 可回退的范围，涉及不可逆数据变更时给出明确的恢复方式。
- 新增应用配置时同步检查 `src/env.validation.ts` 和 `src/config/`。数据库配置变更还要核对 `src/data-source.ts`，确保应用启动和迁移 CLI 对环境变量、默认值及目标数据库的解释一致。禁止把真实凭据写入源码或示例。

## 日志规范
- action 用 `模块.动作` 格式：order.create、user.update
- 每条业务日志必须带业务主键和 userId
- 禁止记录密码、token、完整手机号
- 循环内禁止打日志，改为聚合后打一条
- 排障用的细节一律用 debug 级

## 测试与交付

- 在 `nest-start/` 下运行与改动相关的 `npm run lint`、`npm test`、`npm run build`。涉及 HTTP 行为、全局异常处理或模块装配时，运行 `npm run test:e2e`。沿用 Vitest 和 Supertest。
- 单元测试覆盖业务规则和错误分支。接口测试从实际 HTTP 入口验证状态码和响应结构，并按改动范围覆盖非法输入、权限、资源不存在或冲突。依赖 MySQL 行为的查询和迁移使用隔离的 MySQL 库验证。
- 交付说明列出修改的文件、可观察的行为变化、实际执行的验证及结果。涉及配置或迁移时，说明部署顺序。无法执行的验证写明原因。最后给出建议提交信息，由用户自行提交。