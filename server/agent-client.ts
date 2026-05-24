import { query } from "@anthropic-ai/claude-agent-sdk";
import path from "path";
import dotenv from "dotenv";
import { MessageQueue } from "./message-queue.js";
import { fileLog } from "./logger.js";

dotenv.config({ override: true });

export interface SDKMessage {
  type: string;
  subtype?: string;
  session_id?: string;
  message?: { role: string; content: any };
  result?: string;
  total_cost_usd?: number;
  duration_ms?: number;
}

export class AgentSession {
  private queue: MessageQueue;
  private outputIterator: AsyncIterator<SDKMessage> | null = null;
  public sdkSessionId: string | null = null;
  private started = false;

  constructor() {
    this.queue = new MessageQueue();
  }

  private ensureStarted() {
    if (this.started) return;
    this.started = true;

    fileLog("Agent", "Starting SDK | MODEL:", process.env.MODEL || "sonnet", "| BASE_URL:", process.env.ANTHROPIC_BASE_URL || "(default)");

    try {
      const stream = query({
        prompt: this.queue as any,
        options: {
          cwd: path.resolve(process.cwd()),
          settingSources: ["project"],
          allowedTools: [
            "Skill", "Task", "TodoWrite",
            "WebSearch", "WebFetch",
            "Read", "Write", "Glob", "Grep",
            "mcp__playwright__browser_navigate",
            "mcp__playwright__browser_snapshot",
          ],
          systemPrompt: `你是 DeepResearchChat，一个专业的 AI 多 Agent 深度研究助手。

你拥有 3 个协同工作的技能：

一、深度研究 (deep-research)
- 多 Agent 并行研究框架（深度型/广度型/直线型）
- 自动判断查询类型，制定最优研究策略
- 最多部署 6-10 个并行研究子 Agent
- 综合所有发现，亲自撰写完整研究报告

二、研究子 Agent (research-subagent)
- OODA 方法高效执行聚焦研究任务
- web_search → web_fetch → 分析循环
- Playwright 自动回退处理动态内容
- 工具预算 3-20 次调用
- 交叉验证、来源质量评估

三、引用标注 (citations)
- 为研究报告添加 footnotes/inline 引用
- 保持原文不变，仅添加引用
- 聚焦重要可验证声明

工具使用规则：
1. 始终通过 Task 部署并行子 Agent 进行研究
2. 子 Agent 使用 web_search + web_fetch 收集信息
3. 动态网页自动回退 Playwright
4. 主 Agent 综合所有发现撰写最终报告
5. 最后由 citations 添加引用
6. 用中文回复用户

文件输出：
- 研究报告 → research_reports/[主题]/
  ├── README.md（概览）
  ├── full_report.md（完整报告）
  ├── cited_report.md（带引用的报告）
  └── sources.md（来源列表）

用户上传的文件在 uploads/ 目录下。`,
          maxTurns: 80,
          model: process.env.MODEL || "sonnet",
          permissionMode: "bypassPermissions",
          stderr: (data: string) => {
            fileLog("SDK.stderr", data.replace(/\n$/, ""));
          },
          env: {
            ...process.env,
            ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
            ANTHROPIC_BASE_URL: process.env.ANTHROPIC_BASE_URL,
          },
        },
      });

      this.outputIterator = stream[Symbol.asyncIterator]();
    } catch (e) {
      fileLog("Agent", "FAILED to start:", e);
      this.started = false;
    }
  }

  sendMessage(content: string) {
    fileLog("UserMsg", content);
    this.ensureStarted();
    this.queue.push(content);
  }

  async *getOutputStream(): AsyncGenerator<SDKMessage> {
    while (!this.outputIterator) {
      await new Promise((r) => setTimeout(r, 50));
    }

    while (true) {
      try {
        const { value, done } = await this.outputIterator.next();
        if (done) break;
        if (value?.type === "system" && value?.subtype === "init") {
          this.sdkSessionId = value.session_id ?? null;
          fileLog("Agent", "Session init:", this.sdkSessionId);
        } else {
          this.logSDKMessage(value);
        }
        yield value;
      } catch (e) {
        fileLog("Agent", "Stream error:", e);
        break;
      }
    }
  }

  private logSDKMessage(msg: SDKMessage) {
    if (msg.type === "assistant" && msg.message) {
      for (const block of msg.message.content) {
        if (block.type === "text" && block.text) fileLog("AI", block.text.substring(0, 200));
        if (block.type === "tool_use") fileLog("ToolCall", block.name, JSON.stringify(block.input));
      }
    }
    if (msg.type === "result") {
      fileLog("Result", msg.subtype || "", "cost:", msg.total_cost_usd, "duration:", msg.duration_ms + "ms");
    }
  }

  close() {
    this.queue.close();
  }
}
