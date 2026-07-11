## 1. 架构设计

```mermaid
flowchart TD
    subgraph Frontend["前端 (React + TypeScript + Vite)"]
        A["主页面 (App.tsx)"]
        B["热键监听 Hook (useHotkey)"]
        C["API Key 管理 (useApiKey)"]
        D["语音助手面板 (iframe/VoiceAssistant)"]
        E["设置面板 (SettingsPanel)"]
    end
    
    subgraph VoicePanel["语音面板子页面 (public/assistant.html)"]
        F["音频录制 (MediaRecorder)"]
        G["音频可视化 (Waveform Canvas)"]
        H["ASR 流式客户端"]
        I["LLM 流式对话客户端"]
        J["对话渲染 (Markdown + Streaming)"]
    end
    
    subgraph Backend["后端代理 (Express)"]
        K["API Key 代理中间件"]
        L["MiMo ASR 流式代理"]
        M["MiMo LLM 流式代理"]
    end
    
    subgraph External["小米 MiMo API 服务"]
        N["MiMo-v2.5-asr (语音识别)"]
        O["MiMo-v2.5 (大语言模型)"]
    end
    
    A --> B
    A --> C
    A --> D
    A --> E
    D --> F
    D --> G
    D --> H
    D --> I
    D --> J
    
    F --> H
    H -->|WebSocket/POST| L
    I -->|SSE/Fetch Stream| M
    L -->|流式音频上传| N
    M -->|流式对话请求| O
    
    K -.->|注入 Authorization| L
    K -.->|注入 Authorization| M
```

**架构说明**：
- 采用 React + Express 全栈架构，避免 API Key 暴露在前端代码中
- 语音助手面板使用 iframe 加载独立 HTML 子页面（public/assistant.html），实现用户要求的"子HTML页面动态可视化"
- 后端 Express 服务器作为 API 代理，转发前端请求到小米 MiMo API，并在服务端注入 API Key，确保密钥安全
- ASR 使用流式传输，LLM 回答使用 SSE (Server-Sent Events) 或 Fetch ReadableStream 实现流式输出
- 前端使用浏览器原生 MediaRecorder API 进行音频录制，Canvas 绘制音频波形

## 2. 技术说明
- **前端**：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand（状态管理）
- **初始化工具**：vite-init（react-express-ts 模板）
- **后端**：Express@4 + TypeScript（ESM 格式）
- **音频处理**：浏览器原生 MediaRecorder API + Web Audio API（波形可视化）
- **Markdown 渲染**：react-markdown + remark-gfm
- **图标**：lucide-react
- **外部 API**：小米 MiMo Token Plan API（MiMo-v2.5 文本模型 + MiMo-v2.5-asr 语音识别模型）

## 3. 路由定义

### 前端路由
| 路由 | 用途 |
|------|------|
| / | 主页面，包含欢迎引导、API Key 配置入口 |
| /assistant.html | 语音助手面板子页面（通过 iframe 嵌入，也可独立访问） |

### 后端 API 路由
| 路由 | 方法 | 用途 |
|------|------|------|
| /api/config | GET | 获取当前配置（是否已设置 API Key） |
| /api/config | POST | 保存/更新 API Key |
| /api/chat | POST | MiMo-v2.5 对话接口（流式响应） |
| /api/asr/stream | WebSocket | MiMo-v2.5-asr 流式语音识别接口 |
| /api/asr/transcribe | POST | MiMo-v2.5-asr 非流式识别接口（备选） |

## 4. API 定义

### 4.1 配置接口
```typescript
// POST /api/config
interface SaveConfigRequest {
  apiKey: string;
  hotkey?: string; // 默认 "Ctrl+Shift+A"
}

interface SaveConfigResponse {
  success: boolean;
  message?: string;
}

// GET /api/config
interface GetConfigResponse {
  hasApiKey: boolean;
  hotkey: string;
}
```

### 4.2 对话接口（流式）
```typescript
// POST /api/chat
interface ChatRequest {
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  stream?: boolean; // 默认 true
}

// 流式响应: SSE format
// data: {"id":"...","choices":[{"delta":{"content":"..."}}]}
// data: [DONE]
```

### 4.3 ASR 语音识别接口（流式 WebSocket）
```typescript
// WebSocket /api/asr/stream
// Client -> Server: 二进制音频帧 (WebM/Opus or PCM)
// Server -> Client: 
interface ASRResult {
  type: 'partial' | 'final';
  text: string;
  isFinal?: boolean;
}
```

## 5. 服务端架构图

```mermaid
flowchart LR
    Client["前端 Client"] --> Router["Express Router"]
    
    subgraph Middleware["中间件层"]
        Auth["API Key 注入中间件"]
        Cors["CORS 中间件"]
        Logger["请求日志中间件"]
    end
    
    subgraph Services["服务层"]
        ConfigService["ConfigService<br/>(localStorage/内存存储)"]
        ChatService["ChatService<br/>(MiMo LLM 代理)"]
        ASRService["ASRService<br/>(MiMo ASR WebSocket 代理)"]
    end
    
    subgraph MimoAPI["小米 MiMo API"]
        LLM_API["/v1/chat/completions"]
        ASR_API["/v1/audio/transcriptions (流式)"]
    end
    
    Router --> Cors
    Router --> Logger
    Router --> Auth
    
    Router -->|/api/config| ConfigService
    Router -->|/api/chat| ChatService
    Router -->|/api/asr| ASRService
    
    ChatService --> LLM_API
    ASRService --> ASR_API
    
    Auth -.->|读取 API Key| ConfigService
```

## 6. 数据模型

### 6.1 数据存储
本项目为轻量级纯前端+代理应用，无需数据库。数据存储策略如下：

```mermaid
erDiagram
    APP_CONFIG ||--o{ CHAT_SESSION : has
    APP_CONFIG {
        string apiKey "加密存储于内存/后端"
        string hotkey "热键组合"
        string voice "ASR音色配置"
    }
    CHAT_SESSION {
        string id "会话ID"
        timestamp createdAt "创建时间"
        array messages "消息列表"
    }
    MESSAGE {
        string role "user/assistant/system"
        string content "消息内容"
        timestamp timestamp "时间戳"
    }
    CHAT_SESSION ||--o{ MESSAGE : contains
```

### 6.2 存储方式
- **API Key**：存储于后端服务内存中（不持久化到磁盘，服务重启需重新输入），或通过 HTTP-only Cookie 安全存储
- **用户配置（热键等）**：存储于浏览器 localStorage
- **对话历史**：存储于浏览器内存（会话期间有效），不持久化
- **备选**：API Key 也可使用 localStorage 存储（前端直接调用模式，但会降低安全性）

### 6.3 项目目录结构
```
/workspace
├── src/
│   ├── components/        # React 组件
│   │   ├── ApiKeyModal.tsx
│   │   ├── HotkeyButton.tsx
│   │   └── SettingsPanel.tsx
│   ├── hooks/             # 自定义 Hooks
│   │   ├── useHotkey.ts
│   │   └── useApiKey.ts
│   ├── stores/            # Zustand 状态
│   │   └── appStore.ts
│   ├── App.tsx            # 主应用
│   ├── main.tsx           # 入口
│   └── index.css          # 全局样式
├── public/
│   ├── assistant.html     # 语音助手子页面（iframe嵌入）
│   ├── assistant.js       # 子页面逻辑
│   └── assistant.css      # 子页面样式
├── api/                   # Express 后端
│   ├── index.ts           # 服务入口
│   ├── routes/            # 路由
│   │   ├── config.ts
│   │   ├── chat.ts
│   │   └── asr.ts
│   └── services/          # 业务逻辑
│       ├── configService.ts
│       ├── chatService.ts
│       └── asrService.ts
├── shared/                # 前后端共享类型
│   └── types.ts
├── .trae/documents/       # 文档
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```
