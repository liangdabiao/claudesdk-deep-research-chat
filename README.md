# DeepResearchChat — AI 多Agent深度研究助手

基于 **Claude Agent SDK** 的多 Agent 并行深度研究平台。用户输入研究问题后，系统自动调度 deep-research 主 Agent，部署 1-10 个并行研究子 Agent，使用 web_search + web_fetch + Playwright 进行独立研究，最终综合撰写完整报告并自动添加来源引用。

## 架构

```
用户浏览器 ←WebSocket→ Express Server ←→ Claude Agent SDK ←→ 3 个 Skills
                          ↓                              ↓
                 research_reports/              Web Search + Fetch
                     (研究报告)                  Playwright MCP
```

## 核心技能

### 1. deep-research（研究总调度）

自动判断查询类型并部署并行子 Agent：

| 类型 | 策略 | 子 Agent | 示例 |
|------|------|----------|------|
| 深度型 | 多视角分析 | 3-4 | "2008金融危机的成因？" |
| 广度型 | 独立子题 | 2-5 | "比较 AWS/Azure/GCP" |
| 直线型 | 单 Agent | 1 | "东京人口是多少？" |

### 2. research-subagent（研究执行者）

OODA 方法论（Observe → Orient → Decide → Act）执行聚焦研究：
- web_search → web_fetch → 分析循环
- Playwright 自动回退处理动态内容
- 工具预算 3-20 次调用
- 来源质量评估和交叉验证

### 3. citations（引用标注）

- footnotes / inline 引用格式
- 保持原文不变，仅添加引用
- 聚焦重要可验证声明

## 工作流程

```
用户提问 → [deep-research] 评估分类
  ├── Task(subagent-1) → web_search → web_fetch → 返回发现
  ├── Task(subagent-2) → web_search → web_fetch → 返回发现
  └── Task(subagent-3) → web_search → web_fetch → 返回发现
[deep-research] 综合撰写报告
[citations] 添加引用 → 保存到 research_reports/
```

## 产出物结构

```
research_reports/[主题]/
├── README.md              # 概览
├── full_report.md         # 完整研究报告
├── cited_report.md        # 带引用的报告
└── sources.md             # 来源列表
```

## 快速开始

### 1. 环境要求

- Node.js >= 18

### 2. 配置环境变量

```env
ANTHROPIC_API_KEY=your-key
ANTHROPIC_BASE_URL=https://api.deepseek.com/anthropic
MODEL=deepseek-v4-flash
PORT=3011
```

### 3. 安装依赖

```bash
npm install
```

### 4. 启动开发模式

```bash
npm run dev
```

访问 `http://localhost:5173`。

### 5. 生产构建

```bash
npm run build
npm start
```

访问 `http://localhost:3011`。

## 使用方式

1. **学术研究** — "帮我深度研究量子计算的最新进展"
2. **行业分析** — "帮我做一个新能源汽车行业的竞争分析"
3. **技术评估** — "帮我评估 React vs Vue vs Svelte"
4. **市场调研** — "帮我做一个东南亚电商市场的深度调研"
5. **快捷模板** — 点击欢迎页的四个模板
6. **上传资料** — 点击 📎 上传 PDF/Word 等参考资料
7. **查看报告** — 左侧「研究报告」面板实时展示

## MCP 配置

Playwright MCP 用于动态网页渲染（`.claude/settings.json`）：

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@anthropic-ai/mcp-playwright"]
    }
  }
}
```

## 技术栈

- **Claude Agent SDK** — AI Agent 调度、技能系统
- **Playwright MCP** — 动态网页渲染回退
- **Express** — HTTP + WebSocket 服务器
- **React 18** — 前端 UI（三栏青色主题）
- **Tailwind CSS 4** — 样式
- **Vite 6** — 构建工具
- **TypeScript** — 类型安全



## 感谢和参考
https://linux.do/  感谢佬友，

https://github.com/liangdabiao/claudesdk-skill  AI生成claude-agent-sdk 项目
