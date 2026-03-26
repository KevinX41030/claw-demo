# Castaly Onlook HTML Demo

一个独立的最小 demo，用来验证这条产品路径：

- 设计师在画布里选中真实 HTML 节点
- 通过和 AI 对话生成样式稿提案
- 先看 diff，再决定是否应用到源文件

当前版本刻意只做一件事：

- `iframe` 画布预览
- `AI Inspect` 选区
- 真实 workspace 文件
- 真实模型提案生成
- patch preview / apply / revert last
- 只读 source 面板

## 启动

```bash
npm install
npm run dev:server
npm run dev
```

默认地址：

- `http://localhost:3010`
- server: `http://localhost:3011`

## 配置真实模型

最简单的方式是用环境变量：

```bash
export OPENAI_API_KEY=...
export OPENAI_BASE_URL=https://api.openai.com/v1
export OPENAI_MODEL=gpt-4.1-mini
```

也可以写到：

```text
.ai-workbench/provider.json
```

格式：

```json
{
  "apiKey": "YOUR_KEY",
  "baseUrl": "https://api.openai.com/v1",
  "model": "gpt-4.1-mini"
}
```

## 说明

这个版本复用了 `castaly-demo` 的工作台交互和视觉语气，但技术思路更接近 `onlook`：

- 画布和源码分离
- DOM 节点带稳定锚点 `data-ca-node`
- 改动先生成提案而不是直接写入
- 真实源文件落在 `workspace/`
- AI 提案经由本地 server 调真实模型 API
