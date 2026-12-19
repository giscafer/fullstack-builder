“多 Agent”是过去两年最容易被过度使用的概念之一。很多系统明明一个 Agent 加几个工具就能解决，却拆成了五个角色、三层主管、无休止的对话，最后成本翻倍、延迟不可控、问题定位不了。

多 Agent 系统只有在解决单 Agent 的结构性限制时才有意义：上下文隔离、并行探索、职责专注、独立审查。

## 先问：为什么不能一个 Agent 做完

单 Agent 的瓶颈通常有三个：

1. **上下文被污染**：调研任务读了 20 个网页，主循环还要同时写报告、做校验，窗口很快被填满。
2. **工具太多**：几十个工具让模型难以选择，也增加误用风险。
3. **需要独立视角**：写完代码的 Agent 检查不出自己的系统性错误，需要独立的评审者。

多 Agent 可以分别应对：

- 子 Agent 有独立上下文，只把摘要交回主 Agent。
- 每个专家 Agent 只暴露自己领域的工具。
- 评审 Agent 拥有不同的指令、工具与评测标准。

但如果你没有这些问题，多 Agent 只会带来额外开销。

## 五种常见拓扑

| 模式 | 怎么工作 | 适用 | 主要风险 |
| --- | --- | --- | --- |
| Supervisor | 一个主管 Agent 决定调用哪个专家，汇总结果 | 任务需要路由到不同能力 | 主管成为瓶颈与单点错误 |
| Handoff / Swarm | 当前 Agent 直接把控制权交给另一个 Agent | 客服分流、专业转接 | 控制权来回踢皮球，缺少全局视角 |
| Pipeline | A 产出交给 B，再交给 C | 内容生成、编译、审查 | 上游错误在链条中放大 |
| Map-Reduce | 把任务拆成多个并行子任务，最后合并 | 多文档分析、批量调研 | 成本、并发、结果合并与部分失败 |
| Reflection / Evaluator | 生成者与评审者交替改进 | 代码、写作、方案优化 | 评审者被生成者同化，或无限循环 |

## Supervisor：主管 + 专家

LangGraph 里可以用一个主管节点根据状态路由到不同专家 Agent，专家完成后再回到主管。也可以用 `Command(goto="expert", update={...})` 实现 handoff。

```python
from typing import Literal
from langgraph.types import Command

def supervisor(state: TeamState) -> Command[Literal["researcher", "coder", "reviewer", "finish"]]:
    # 真实实现通常让模型根据任务与当前进度选择下一个专家
    next_step = route_with_model(state["task"], state["progress"])
    if next_step == "done":
        return Command(goto="finish", update={"status": "ready_to_finish"})
    return Command(goto=next_step, update={"last_route": next_step})
```

主管模式的难点不在“调用哪个 Agent”，而在**状态设计**：

- 专家只返回结构化结果，不把整个上下文倒回主管。
- 每个专家的输出有 schema 与来源，主管可以验证。
- 设最大轮次与预算；连续两轮没有新信息就退出。
- 主管不应该反复把同一任务派给同一个专家，除非输入发生变化。

## Handoff：把控制权交出去

Handoff 适合“用户的问题应该由另一个专家继续处理”的场景。例如客服机器人识别到退款争议，把会话连同摘要交给人工或争议处理 Agent。

与 Supervisor 的区别是：Handoff 之后，原 Agent 可能不再参与；Supervisor 始终保留控制权。

Handoff 的风险是“踢皮球”：A 交给 B，B 又交回 A。防护办法：

- 每个 Agent 只能交给白名单内的下一跳。
- 每次 handoff 附带到目前为止的决策摘要与未解决问题。
- 记录交接次数，超过阈值就升级给人类。
- 交接必须带原因与明确的下一步目标。

## Map-Reduce：并行，但别失控

并行适合独立子任务，例如给 12 个竞品各写一份摘要，再合成比较报告。

```python
from langgraph.types import Send

def fan_out(state: ResearchState) -> list[Send]:
    return [Send("analyze_company", {"company": name}) for name in state["companies"]]

def merge_analyses(state: ResearchState) -> dict:
    # 每个并行分支都应带 company 标识，避免按返回顺序错配
    return {"report": synthesize(state["analyses"])}
```

必须设计三件事：

- **并发上限**：不要让 100 个分支同时调用同一个 API。
- **部分失败**：某分支失败时，是重试、跳过并标注，还是整体失败？
- **汇总质量**：汇总节点不能假设每个分支都成功，也不能把 12 份完全相同的摘要拼在一起。

Map-Reduce 很适合作为“子图或子 Agent 并行”，而不是让多个 Agent 在自由对话里互相协调。

## Reflection：生成与审查分开

Reflection 让一个 Agent 生成，另一个 Agent 根据明确标准审查并给出修改意见。它可以显著提升代码、方案与写作质量，但前提是**评审标准外部化**。

```text
生成者：根据需求写实现。
评审者：只检查四件事：
  1. 是否满足验收用例；
  2. 是否有未处理的错误分支；
  3. 是否引入越权文件访问；
  4. 测试是否真的运行并通过。
输出 JSON：pass / issues / required_changes。
```

如果没有明确 rubric，评审者很容易变成“看起来不错”的复读机，或者提出无尽的小建议。设置最大迭代次数（例如 2 轮），并且在达到标准后必须停止。

## 多 Agent 的成本与失败模式

- **Token 成本倍增**：每个 Agent 都有自己的系统提示、工具定义与上下文。
- **延迟叠加**：串行流水线会把每一步延迟相加；并行又受速率限制。
- **错误级联**：上游 Agent 的一个错误假设会被下游当作事实。每一跳都要保留来源与置信度。
- **上下文交接丢失**：只传结果不传约束，下游会做出违背原始目标的决策。
- **责任不清**：出错后不知道哪个 Agent 做的决定。需要 trace、角色与版本。
- **无限对话**：Agent 之间互相“确认”，需要最大轮次与终止条件。

:::pitfall 不要按组织架构图设计 Agent
“产品经理 Agent、开发 Agent、测试 Agent、运营 Agent”听起来完整，但如果没有清晰的上下文边界、交付 schema 与终止条件，它们只是把人类的沟通成本复制进了 token。先从单 Agent 加专业工具开始，只有在上下文或权限需要隔离时才拆。
:::

## 子 Agent 与工具的区别

在 Deep Agents 中，子 Agent 通过 `task` 工具被主 Agent 委派。它和普通工具的区别在于：

- 子 Agent 可以自己多步推理、调用工具。
- 它有独立的上下文窗口，只返回最终报告。
- 它通常拥有不同或更窄的工具集与权限。

适合委派给子 Agent 的任务：

- 需要阅读大量资料并只返回摘要。
- 可以并行处理的独立子问题。
- 需要专门工具与指令的领域任务。
- 需要独立审查的任务。

不适合委派的任务：一句话就能完成的简单查询、需要主 Agent 连续上下文的任务、没有明确验收标准的开放任务。

## 决策清单

设计多 Agent 之前，先回答：

- 单 Agent 是否因为上下文、工具数量或审查需求而不可行？
- 每个 Agent 的职责能否用一句话说清，并且有独立验收标准？
- 它们之间交接什么？只传结构化结果够不够？
- 谁维护全局状态？谁对最终结果负责？
- 最大轮次、token、时间与人工升级路径是什么？
- 出问题时能否回放每个 Agent 的输入输出？

如果这些问题答不清，先把单 Agent 的上下文、工具与评测做好。多 Agent 是解决结构问题的架构手段，不是让 Demo 看起来更高级的装饰。

:::interview “什么时候需要多 Agent？”与“多 Agent 怎么避免失控？”
第一问答结构限制：上下文隔离、并行、专精、独立评审。第二问答治理：明确交接 schema、最小共享状态、白名单路由、最大轮次与预算、来源追踪、人工升级，以及独立的 trace。能说出“什么时候不用”比能说出多少种模式更加分。
:::

## 延伸阅读

- [LangGraph：Multi-agent](https://docs.langchain.com/oss/python/langgraph/multi-agent)
- [LangChain：Subagents](https://docs.langchain.com/oss/python/langchain/multi-agent)
- [Deep Agents：Subagents](https://docs.langchain.com/oss/python/deepagents/subagents)
- [Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
