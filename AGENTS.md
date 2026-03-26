# AGENTS.md

## Product Thesis

This project is not an "AI page generator".

This project exists to eliminate the visual translation labor between design intent and frontend styling implementation.

The core value is:

- let designers define visual direction through selection + conversation
- turn those decisions into a concrete interactive frontend draft
- remove the low-value work where frontend engineers manually translate design intent into CSS

The product is therefore best understood as:

- a designer-led interactive design delivery layer
- an AI-native frontend visual specification workflow
- a system for collapsing design handoff into inspectable, runnable HTML/CSS output

## What We Are Replacing

We are replacing:

- manual design-to-CSS translation
- repeated back-and-forth about spacing, hierarchy, color, radius, states, and layout details
- frontend re-implementation of already-decided visual direction
- the handoff gap between a visual draft and a runnable mockup

We are not replacing:

- frontend engineering as a whole
- product logic
- state management
- data integration
- accessibility engineering
- performance engineering
- long-term maintainability concerns

In short:

- designers should own visual decisions
- AI should operationalize those decisions
- frontend engineers should spend less time rebuilding styling intent from scratch

## Key Product Insight

Developers with AI can generate interfaces.
That does not mean they can solve open-ended design problems.

Design remains an open-ended discipline:

- multiple outputs may be valid
- visual direction is not reducible to pure functionality
- brand, tone, hierarchy, trust, and taste still require design judgment

Because of that, this project must optimize for:

- helping designers make and refine visual decisions
- making those decisions concrete and reviewable
- converting those decisions into runnable frontend output

It must not optimize for:

- generic one-shot page generation
- "just prompt it and accept whatever comes back"
- abstract AI demos with no real design-review loop

## Implementation Principle

The highest-efficiency expression of this product value is:

- select a real DOM element
- express intent in natural language
- generate a structured proposal
- preview the result in a real canvas
- inspect the source diff
- apply or revert safely

Every future feature should be evaluated against this question:

"Does this reduce the time and ambiguity between design intent and a runnable frontend visual result?"

If the answer is no, it is probably not core.

## Current Demo Direction

This repository currently focuses on a minimal proof of that workflow:

- real HTML/CSS workspace files
- iframe canvas preview
- inspectable DOM nodes with stable anchors
- AI-generated style proposals
- patch preview
- apply / revert

This is intentional.

We are proving the design-delivery loop first, not building a full design suite.

## Product Guardrails

When extending this project, preserve these rules:

- HTML/CSS output is a delivery surface, not the product thesis by itself
- the product must stay designer-led, not developer-led
- the system should generate reviewable proposals, not hidden mutations
- design intent must remain inspectable and reversible
- source output should stay real and runnable
- new features should reduce translation work, not create another authoring layer

## Near-Term Priorities

Near-term work should bias toward the following:

- improve proposal quality and action validity
- improve selection fidelity and anchor stability
- improve how clearly the system explains and previews visual changes
- improve how the output serves as a real frontend design specification
- improve speed from intent to accepted visual result

Avoid over-investing in:

- generic chat UX
- broad no-code features
- non-reviewable auto-apply behavior
- features that make the product feel like a toy AI generator

## 中文版

## 产品命题

这个项目不是一个“AI 生成页面工具”。

这个项目存在的意义，是消灭设计意图到前端样式实现之间那层低价值的视觉翻译劳动。

核心价值是：

- 让设计师通过选区 + 对话来定义视觉方向
- 把这些设计决策直接转成具体、可运行的交互稿
- 减少前端工程师手工把设计意图翻译成 CSS 的工作

因此，这个产品更准确的定义是：

- 一个由设计师主导的交互式设计交付层
- 一个 AI 原生的前端视觉规格工作流
- 一个把设计交付压缩成可 inspect、可运行 HTML/CSS 输出的系统

## 我们替代的是什么

我们替代的是：

- 设计到 CSS 的人工翻译
- 围绕间距、层级、颜色、圆角、状态、布局细节的反复来回沟通
- 前端对已经被决定的视觉方向再做一遍样式实现
- 从视觉稿到可运行交互稿之间的 handoff 断层

我们不替代的是：

- 前端工程整体
- 产品逻辑
- 状态管理
- 数据接入
- 可访问性工程
- 性能工程
- 长期可维护性的工程问题

一句话：

- 设计师负责视觉决策
- AI 负责把这些决策操作化
- 前端工程师应当更少做样式还原，更多做真正的产品工程

## 关键产品判断

开发者配合 AI 确实可以生成界面。
但这不等于他们能解决开放性的设计问题。

设计仍然是一个开放命题：

- 往往存在多个合理答案
- 视觉方向不能只由功能目标推出
- 品牌感、语气、层级、信任感和审美判断仍然属于设计师

因此，这个项目必须优先优化：

- 帮设计师更快做视觉决策
- 让这些决策变得具体、可审阅
- 把这些决策直接转成可运行的前端输出

而不是去优化：

- 泛化的一次性页面生成
- “随便 prompt 一下直接接受结果”
- 没有设计评审闭环的 AI 演示型体验

## 实现原则

这个产品价值最高效的体现方式应该是：

- 选中真实 DOM 元素
- 用自然语言表达意图
- 生成结构化提案
- 在真实画布中预览
- 查看源码 diff
- 安全地 apply 或 revert

后续每一个功能都应该用这个问题来判断：

“这个功能有没有减少从设计意图到可运行前端视觉结果之间的时间和歧义？”

如果答案是否定的，那大概率就不是核心能力。

## 当前 Demo 方向

这个仓库当前专注于验证这条最小闭环：

- 真实 HTML/CSS workspace 文件
- iframe 画布预览
- 带稳定锚点的可 inspect DOM 节点
- AI 生成样式提案
- patch 预览
- apply / revert

这是刻意为之。

我们现在优先验证的是“设计交付闭环”，不是去做一整套设计平台。

## 产品护栏

扩展这个项目时，必须保持这些规则：

- HTML/CSS 输出是交付层，不是产品命题本身
- 产品必须保持设计师主导，而不是研发主导
- 系统应该生成可审阅提案，而不是暗箱直接改
- 设计意图必须可 inspect、可解释、可回滚
- 输出必须是真实、可运行的源码结果
- 新功能要减少翻译劳动，而不是再造一层新的编辑负担

## 近期优先级

近期实现应该优先做这些事情：

- 提高提案质量和 action 有效性
- 提高选区精度和锚点稳定性
- 提高变更解释和预览的清晰度
- 提高输出作为前端设计规格的可用性
- 提高从设计意图到被接受结果的速度

避免过度投入在这些方向：

- 泛化聊天体验
- 宽泛的 no-code 能力
- 不可审查的自动 apply
- 让产品越来越像一个玩具型 AI 生成器的功能
