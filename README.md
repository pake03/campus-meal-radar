# 饭点雷达

校园食堂决策平台：聚合今日菜单、菜价与同学上报的排队时间，给出按预算、等待时长和菜品类别筛选的推荐。

## 功能

- 学生端：查看食堂、今日菜单、菜品价格和最近排队情报；按预算、等待时间和菜品类别筛选推荐。
- 排队上报：登录后提交等待分钟数、排队热度和备注；单用户对同一食堂 5 分钟冷却一次，超过 30 分钟的数据不再作为实时信息。
- 管理端：管理员添加食堂并发布当日菜品、类别、标签和价格。
- 趋势视图：React + TypeScript 自定义元素嵌入 Vue 页面，展示最近排队变化。
- 服务端：Express + TypeScript API、JWT 登录、基于角色的管理员权限、PostgreSQL 数据库和 Prisma 迁移。

## 技术结构

```text
apps/web       Vue 3 + TypeScript + Vite 主站
apps/insights  React + TypeScript 排队趋势组件
apps/api       Express API + Prisma ORM + PostgreSQL
```

## 本机运行

要求 Node.js 24 或更高版本、npm 11 和 Docker Desktop。

1. 安装依赖：`npm ci`
2. 启动 PostgreSQL：`docker compose up -d postgres`
3. 在项目根目录创建 `.env`，按 `.env.example` 配置 `DATABASE_URL`、`JWT_SECRET`、`PORT`、`NODE_ENV` 和 `VITE_API_BASE`。
4. 初始化数据库并导入演示数据：`npm run db:migrate`，然后 `npm run db:seed`。
5. 启动前后端：`npm run dev`。前端默认在 `http://localhost:5173`，API 在 `http://localhost:8787`。

演示账号由 seed 脚本创建：`student@demo.edu` 和 `admin@demo.edu`。开发环境默认密码分别为 `student123` 和 `admin123`。正式部署时必须通过 `SEED_STUDENT_PASSWORD`、`SEED_ADMIN_PASSWORD` 设置自己的值，并在首次演示后更换管理员密码。

## 一键容器运行

`docker compose up --build -d` 会启动 PostgreSQL、执行迁移和幂等 seed，然后由 API 服务同时托管 Vue 静态页面。访问 `http://localhost:8787`，健康检查地址为 `/api/health`。要停止应用可执行 `docker compose down`；保留数据卷。删除数据库数据时需另外执行 `docker compose down -v`。

## 环境变量

| 变量 | 用途 |
| --- | --- |
| `DATABASE_URL` | PostgreSQL 连接串；容器网络内主机名应使用 `postgres` 或云数据库地址 |
| `JWT_SECRET` | JWT 签名密钥；生产环境至少 32 个字符，建议使用随机生成值 |
| `PORT` | API 监听端口，默认 `8787` |
| `NODE_ENV` | `development` 或 `production` |
| `VITE_API_BASE` | 前端 API 前缀，默认 `/api` |
| `SEED_STUDENT_PASSWORD` | seed 创建的演示学生密码；生产环境必须显式设置 |
| `SEED_ADMIN_PASSWORD` | seed 创建的管理员密码；生产环境必须显式设置 |

生产部署时在平台环境变量中设置以上密钥，并配置持久化 PostgreSQL。仓库里的本地 Compose 凭据只用于本机体验，不得直接复用于公网数据库。Docker 镜像暴露 `8787` 端口，平台需将外部 Web 端口转发到该端口。

## 测试与构建

```bash
npm run test
npm run test:coverage
npm run build
```

覆盖率门槛为语句、分支、函数和行覆盖率均不低于 50%。目前 Vue 前端核心服务、React 趋势组件和 API 均分别执行覆盖率校验。

## 文档与演示

- `docs/设计说明书.md`：设计文档 Markdown 源稿。
- `docs/设计说明书.docx`：课程提交用设计说明书。
- `docs/演示视频脚本.md`：供项目作者自行录制的约两分钟演示分镜和旁白。

演示菜单和排队趋势为合成样例数据，不代表真实校内价格或实时人流。页面中的排队信息由用户上报，可靠性取决于上报时效与样本量。
