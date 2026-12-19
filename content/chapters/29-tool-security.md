工具是 Agent 的手脚，也是它最容易被利用的部分。即使 Prompt Injection 无法被完全阻止，只要工具实现足够稳健，攻击者也很难把“说服模型”变成“读取密钥”或“执行任意命令”。

本章按攻击面拆解工具实现：路径、命令、网络、密钥、输出与供应链。

## 1. 路径：不要相信模型给的字符串

常见绕过：

- `../../etc/passwd` 路径穿越。
- `notes.md/../../.ssh/id_rsa` 混合分隔符。
- 符号链接指向工作区外。
- URL 编码、Unicode 归一化差异。
- 压缩包内的 `../`（Zip Slip）。
- 检查与使用之间文件被替换（TOCTOU）。

基础做法是规范化并验证根目录：

```python
from pathlib import Path

def resolve_under(root: Path, user_path: str) -> Path:
    root = root.resolve()
    if "\x00" in user_path:
        raise ValueError("invalid path")
    candidate = (root / user_path).resolve()
    if candidate != root and root not in candidate.parents:
        raise ValueError("path outside workspace")
    return candidate
```

但这还不够：

- `resolve()` 会解析符号链接，可能在检查后文件被替换。高安全场景使用基于文件描述符（如 `openat` 系列）的操作，或限制工作区不包含符号链接。
- Windows 下要处理盘符、UNC 路径、短文件名、ADS（`file.txt:stream`）与大小写。
- 上传压缩包要逐项校验解压路径、文件数量、总大小与压缩比，防止 Zip Slip 与解压炸弹。
- 工具不返回工作区外的绝对路径；错误信息也不泄露宿主机目录结构。

## 2. 命令：拒绝字符串拼接

最危险的模式：

```python
subprocess.run(f"git log {user_arg}", shell=True)
```

模型只需传 `user_arg = ".; rm -rf /"`。不要试图用黑名单过滤 `; | & $()`，编码与解释器差异会让绕过层出不穷。

安全模式：

```python
import subprocess

MINIMAL_ENV = {"PATH": "/usr/bin:/bin", "HOME": "/tmp/sandbox-home", "LANG": "C.UTF-8"}

def run_git(args: list[str], workspace: str) -> subprocess.CompletedProcess:
    allowed_subcommands = {"status", "diff", "log"}
    if not args or args[0] not in allowed_subcommands:
        raise ValueError("command not allowed")
    return subprocess.run(
        ["git", *args],
        cwd=workspace,
        shell=False,
        env=MINIMAL_ENV,
        capture_output=True,
        text=True,
        timeout=20,
    )
```

要点：

- 程序名固定，参数用数组传递，`shell=False`。
- 用 allowlist 限定子命令与必要参数，而不是只靠黑名单。
- 最小环境变量，避免模型或脚本读取宿主的密钥、代理与配置。
- 超时、输出上限与 `cwd` 限制。
- 更强的隔离：在沙箱中执行，网络出口按需开放，凭证不注入。
- 明确记录命令、返回码与截断后的输出，供审计。

即使使用允许列表，也要评估命令自身能力：例如 `git` 可以配置 `core.pager` 执行命令、读取配置文件，`find -exec`、`curl -o` 都能造成副作用。**能列举的攻击方式越多，越应该用沙箱而不是靠单层参数过滤。**

## 3. 网络：防 SSRF 与数据外泄

模型可以生成任意 URL，攻击者可以诱导它访问：

- `http://127.0.0.1:8080/admin`
- `http://169.254.169.254/latest/meta-data/`（云元数据）
- 内网服务、数据库管理端口、Kubernetes API。
- 通过 DNS rebinding 或重定向到达私有地址。
- 用 URL 查询参数把敏感数据带出。

比黑名单更可靠的是 allowlist + 出口代理：

```python
from urllib.parse import urlparse
import ipaddress
import socket

ALLOWED_HOSTS = {"docs.example.com", "api.example.com"}

def assert_allowed_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme != "https":
        raise ValueError("only https allowed")
    if parsed.username or parsed.password:
        raise ValueError("credentials in URL are not allowed")
    if parsed.hostname not in ALLOWED_HOSTS:
        raise ValueError("host not allowed")
    if parsed.port not in (None, 443):
        raise ValueError("port not allowed")

    infos = socket.getaddrinfo(parsed.hostname, 443, type=socket.SOCK_STREAM)
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if not ip.is_global:
            raise ValueError("private or reserved address blocked")
```

这段代码展示思路，但不是完整的 SSRF 防护：

- 必须只允许 HTTPS，并处理重定向时重新校验每一跳。
- DNS 解析与真正连接之间仍有 TOCTOU（DNS rebinding）。更可靠的是让出口代理做解析并固定连接，或在沙箱侧强制出口规则。
- 如果业务只需要几个固定域名，直接只允许这些域名，比“允许公网”风险小得多。
- 抓取网页时限制响应大小、超时、内容类型与重定向次数。
- 抓取内容是不可信数据，不回填为系统指令。

对于浏览器类工具，还需要处理 `file:`、`javascript:`、`data:` 协议与下载文件。

## 4. 密钥与凭证：不要进入模型与沙箱

密钥防泄漏适合用“不出现在不该出现的层”来做：

- 密钥存放在密钥管理服务，不写入代码、`AGENTS.md`、记忆或项目文件。
- 模型上下文里不放密钥；工具按需从代理获取短期令牌。
- 沙箱环境不继承宿主环境变量；需要外部调用时通过宿主侧代理完成。
- 日志、trace、错误信息做脱敏；不要记录完整请求头与响应体。
- 返回给模型的字段用白名单，不把整行数据库记录或完整配置序列化。
- 密钥扫描纳入 CI 与运行时 Guardrails；一旦发现立即吊销，而不只是从日志里删除。
- 对外发送前做 DLP 检查，阻断密钥、身份信息与未授权数据。

错误信息同样会泄漏。一个 `psycopg2` 异常可能包含 SQL、主机名与部分数据；一个 HTTP 异常可能回显请求头。工具应在边界处把内部错误转换成面向模型的稳定错误码与安全消息，完整错误只进入受控的运维日志。

## 5. 输出处理：模型与工具的结果都可能“可执行”

工具返回值、Markdown 渲染、文件下载与浏览器操作都有二次利用风险：

- **XSS**：模型生成的 Markdown/HTML 若未经清洗直接渲染，可能执行脚本。UI 渲染必须用安全渲染器与内容安全策略；不要用 `dangerouslySetInnerHTML` 渲染模型输出。
- **代码执行**：不要自动运行模型生成的脚本或测试，除非在沙箱里并经过审批。即使运行在沙箱，也要限制网络与凭证。
- **命令与 SQL 二次注入**：工具输出可能被用于拼接另一条命令或查询；同样使用参数化与校验。
- **CSV/公式注入**：模型生成的可下载表格若包含 `=HYPERLINK(...)` 等公式，可能危害用户；导出时转义。
- **链接安全**：外链加 `rel="noreferrer noopener"`；展示 URL 与真实目标一致；对短链与重定向做检查。

## 6. 工具供应链

MCP Server、SDK、插件与依赖包都可能引入风险：

- 只从可信来源安装，锁定版本与哈希。
- 工具描述与 Schema 的变更需要重新审核；对更新做签名或供应链验证。
- MCP Server 使用最小权限凭证，独立沙箱或独立进程。
- 不把宿主机 Docker socket、云账号、用户主目录或长期令牌挂载给第三方工具。
- 移除无用工具与集成；工具越多，攻击面越大、模型选择也越不稳定。

## 7. 输入校验与工具设计

工具入口要像对外 API 一样严谨：

- JSON Schema 校验 + 运行时类型/范围/枚举校验。
- 字符串长度、字符集、路径、URL、ID 格式校验。
- 资源归属与状态检查（订单是否属于该用户，是否处于可退款状态）。
- 幂等键、并发控制与事务。
- 返回稳定、可理解、无敏感信息的错误码。
- 限制单次返回大小与条数；按页返回，避免上下文被一次结果撑爆。

:::warning 工具描述里的“禁止”不是安全控制
“不要读取工作区外的文件”写在描述里，只能轻微影响模型行为。真正的控制必须出现在代码：根目录校验、令牌 scope、查询条件里的租户过滤、沙箱挂载、网络出口规则。
:::

## 8. 一段完整的安全读取工具

```python
from pathlib import Path
import re

ROOT = Path("/workspace").resolve()
BLOCKED_NAMES = {".env"}
BLOCKED_SUFFIXES = {".key", ".pem"}

def safe_read_text(user_path: str, max_bytes: int = 200_000) -> dict:
    path = (ROOT / user_path).resolve()
    if path != ROOT and ROOT not in path.parents:
        raise PermissionError("path outside workspace")
    if path.name in BLOCKED_NAMES or path.suffix.lower() in BLOCKED_SUFFIXES:
        raise PermissionError("sensitive file blocked")

    size = path.stat().st_size
    if size > max_bytes:
        raise ValueError("file too large")

    text = path.read_text(encoding="utf-8", errors="replace")
    text, had_secret = redact_secrets(text)
    return {
        "path": str(path.relative_to(ROOT)),
        "content": text[:50_000],
        "truncated": len(text) > 50_000,
        "contained_secret": had_secret,
    }
```

（`redact_secrets` 可参考第 09 章的密钥检测实现。）这个工具还应该补齐：符号链接策略、并发修改保护、审计记录、令牌范围校验，以及在沙箱中运行。

:::interview “文件读取工具可能被怎么攻击？怎么防？”
路径穿越与符号链接逃逸、读取 `.env`/SSH 密钥、超大文件拖垮上下文、压缩包炸弹、编码绕过、在返回内容中夹带注入、错误信息泄漏宿主机路径。防护包括规范化与根目录校验、敏感文件硬拦截、大小与长度限制、脱敏与不可信内容标注、最小权限与沙箱、审计。不要只答“用正则过滤 `../`”。
:::

## 延伸阅读

- [OWASP：Path Traversal](https://cheatsheetseries.owasp.org/cheatsheets/Path_Traversal_Cheat_Sheet.html)
- [OWASP：Server-Side Request Forgery Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [OWASP：OS Command Injection Defense](https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html)
- [OWASP LLM Top 10：LLM05 Improper Output Handling](https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/)
