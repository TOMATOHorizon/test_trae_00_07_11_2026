## 1. 架构设计

```mermaid
flowchart TB
    subgraph FE["前端层 React + Vite"]
        UI["监测主控台"]
        PA["Pi Agent 处理中心"]
        CFG["接入配置"]
    end
    subgraph BE["后端层 Express + TS"]
        WH["飞书 Webhook 接收 /webhook/feishu"]
        WS["WebSocket 广播 ws://"]
        API["REST API /api/messages /api/pi-agent"]
        SIM["模拟消息注入器"]
    end
    subgraph DATA["数据层"]
        STORE["信号存储列 内存+文件持久化"]
    end
    subgraph EXT["外部服务"]
        FS["飞书开放平台"]
        PI["Pi Coding Agent"]
    end
    FS --> WH
    WH --> STORE
    SIM --> STORE
    STORE --> WS
    WS --> UI
    UI --> API
    API --> STORE
    API --> PI
    PI --> API
    API --> PA
    CFG --> BE
```

## 2. 技术说明

- **前端**：React@18 + tailwindcss@3 + vite + zustand + react-router-dom
- **初始化工具**：vite-init（模板 `react-express-ts`）
- **后端**：Express@4（ESM + TypeScript），含 WebSocket（ws 库）
- **数据存储**：进程内 Map + 文件快照持久化（`data/messages.json`），符合"假设存储列"定位；预留接口可平滑替换为 SQLite
- **飞书集成**：实现 Webhook 接收端点，含 `url_verification` challenge 应答、`event_v2` 事件解析、签名校验（可选）；支持 `im.message.receive_v1` 事件
- **Pi Agent 集成**：通过 SSE/流式 HTTP 转发窗口消息至配置的 Pi Agent 端点，后端做流式中继

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 监测主控台（实时信号流 + 信息窗口） |
| `/pi-agent` | Pi Agent 处理中心（窗口预览 + 指令编辑 + 流式响应） |
| `/config` | 接入配置（飞书凭证、Pi Agent 端点、模拟注入） |

## 4. API 定义

### 4.1 类型定义

```typescript
// 飞书消息统一结构
interface FeishuMessage {
  id: string;              // 平台内部唯一 ID
  seq: number;             // 信号存储列序号（自增）
  msgId: string;           // 飞书原始 message_id
  chatId: string;          // 飞书 chat_id
  chatName: string;        // 群聊名称（私聊为对方名称）
  chatType: 'p2p' | 'group';
  senderId: string;        // 发送者 open_id
  senderName: string;      // 发送者名称
  senderAvatar?: string;
  messageType: 'text' | 'image' | 'post' | 'file' | 'other';
  content: string;        // 文本正文或富文本摘要
  raw?: unknown;           // 原始事件
  receivedAt: number;      // 平台接收时间戳
}

// 信息窗口
interface MessageWindow {
  startSeq: number;
  endSeq: number;
}

// Pi Agent 转发请求
interface PiAgentRequest {
  window: MessageWindow;
  instruction: string;     // 用户编辑的指令模板
  variables: Record<string, string>;
}

// Pi Agent 响应（流式片段）
interface PiAgentChunk {
  type: 'delta' | 'done' | 'error';
  content?: string;
  error?: string;
}

// 处理历史记录
interface ProcessingRecord {
  id: string;
  window: MessageWindow;
  messageCount: number;
  instruction: string;
  response: string;
  createdAt: number;
  status: 'success' | 'error' | 'streaming';
}
```

### 4.2 端点

| 方法 | 路径 | 用途 |
|------|------|------|
| POST | `/webhook/feishu` | 飞书事件回调入口（challenge + message 事件） |
| GET | `/api/messages` | 查询消息列表，`?start=&end=&limit=` |
| GET | `/api/messages/:seq` | 单条消息详情 |
| GET | `/api/stats` | 统计（总数、窗口内发送者聚合） |
| POST | `/api/pi-agent/process` | 转发窗口至 Pi Agent，返回 SSE 流 |
| GET | `/api/pi-agent/history` | 处理历史 |
| GET | `/api/config` | 读取配置 |
| PUT | `/api/config` | 更新配置 |
| WS | `/ws` | WebSocket 推送新消息 |
| POST | `/api/simulate/inject` | 手动注入一条模拟消息 |
| PUT | `/api/simulate/toggle` | 开关自动模拟注入 |

## 5. 服务端架构图

```mermaid
flowchart LR
    A["Webhook Controller"] --> B["FeishuService"]
    C["REST Controller"] --> D["MessageService"]
    C --> E["PiAgentService"]
    D --> F["MessageRepository"]
    E --> G["PiAgentClient 流式"]
    B --> F
    F --> H["内存 Map + 文件快照"]
    F --> I["WebSocket 广播"]
    SIM["SimulatorService"] --> F
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    FEISHU_MESSAGE ||--|| SENDER : "来自"
    FEISHU_MESSAGE ||--|| CHAT : "属于"
    FEISHU_MESSAGE {
        string id PK
        number seq UK
        string msgId
        string messageType
        string content
        number receivedAt
    }
    SENDER {
        string id PK
        string name
        string avatar
    }
    CHAT {
        string id PK
        string name
        string type
    }
    PROCESSING_RECORD {
        string id PK
        number startSeq
        number endSeq
        string instruction
        string response
        number createdAt
    }
    CONFIG {
        string id PK
        json feishuCredentials
        json piAgentEndpoint
        boolean simulate
    }
```

### 6.2 数据定义语言

使用内存 + 文件持久化，无传统 DDL。文件结构 `data/messages.json`：

```json
{
  "seqCounter": 42,
  "messages": [
    { "id": "uuid-1", "seq": 1, "msgId": "om_xxx", "chatId": "oc_xxx", ... }
  ]
}
```

`data/config.json`：

```json
{
  "feishu": { "appId": "", "appSecret": "", "verificationToken": "", "encryptKey": "" },
  "piAgent": { "endpoint": "", "apiKey": "", "model": "pi-coding-agent" },
  "simulate": false
}
```

`data/history.json`：

```json
{ "records": [ { "id": "...", "window": {...}, ... } ] }
```
