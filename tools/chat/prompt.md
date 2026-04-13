# Chat 对话输入格式说明

## 概述

Chat 模块的 `output.json` 由 `generate.py` 根据主题配置自动生成。
本文档说明生成的对话数据格式，用于手动调整或扩展。

## 对话场景格式

```json
{
  "id": "s1",
  "title": "场景英文标题",
  "theme": "th01_social",
  "messages": [
    { "role": "ask", ... },
    { "role": "reply", ... }
  ],
  "lastDate": "2000-01-01",
  "level": 0
}
```

## 消息格式

每条消息包含以下字段：

```json
{
  "role": "ask",
  "text": "Bonjour, comment tu t'appelles ?",
  "gap_text": "Bonjour, comment tu ___ ?",
  "correct_verb": "t'appelles",
  "scramble": ["Bonjour", "comment", "tu", "t'appelles", "?"],
  "tense": "present",
  "audio": "audio_chat_1_1.mp3",
  "en": "Hello, what's your name?",
  "feedback": {
    "error_tag": "",
    "hint_text": "",
    "explanation": ""
  }
}
```

## 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| role | string | `"ask"` 或 `"reply"` |
| text | string | 完整法语句子 |
| gap_text | string | 带填空的句子，用 `___` 替换动词 |
| correct_verb | string | 正确的动词形式 |
| scramble | array | 句子拆分成的单词数组 |
| tense | string | 时态：`present` / `past` / `future` |
| audio | string | 音频文件名 |
| en | string | 英文翻译 |
| feedback | object | 反馈信息（可选） |

## 音频命名规则

格式：`audio_chat_{场景号}_{消息号}.mp3`

- 场景号：从1开始递增
- 消息号：ask=1, reply=2

示例：`audio_chat_5_1.mp3` = 第5个场景的提问

## 主题分类

| ID | 主题 | 中文 |
|----|------|------|
| th01_social | Social & People | 社交与人物 |
| th02_food | Food & Drinks | 食物与饮料 |
| th03_daily | Daily Routine | 日常生活 |
| th04_transport | Transportation | 交通出行 |
| th05_housing | Housing | 住房家居 |
| th06_health | Health | 健康医疗 |
| th07_work | Work & Study | 工作学习 |
| th08_leisure | Leisure | 休闲活动 |

## 编写原则 (极简模式)

为了降低 A2 级别学习难度，必须遵循以下原则：

1. **一问一答**: 每个场景严禁超过一个来回。
2. **单句逻辑**: 每条消息仅包含一个核心简单句。避免使用 `et`, `mais`, `parce que` 等连接词组合而成的复合句。
3. **内容聚焦**: 问句纯粹提问，答句纯粹回答，不要包含多余的信息。
4. **长度控制**: 每句话建议在 5-10 个单词。

## 场景类型

每个主题生成两类场景：

| 类型 | 描述 |
|------|------|
| Standard Path | 极简日常交流 - 正常的问答 |
| Problem/Conflict | 极简问题解决 - 简单的冲突或说明 |
