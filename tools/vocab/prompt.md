# Vocab 词汇输入格式说明

## 概述

`input.json` 用于定义待生成的词汇数据，按主题和性别分组。

## 文件结构

```json
{
  "主题ID_性别": [
    [词条1],
    [词条2],
    ...
  ]
}
```

## 主题ID命名规则

格式：`th{编号}_{主题名}_{性别}`

| 主题ID | 主题 | 示例 |
|--------|------|------|
| th01_social | 社交与人物 | th01_social_m, th01_social_f |
| th02_food | 食物与饮料 | th02_food_m, th02_food_f |
| th03_daily | 日常生活 | th03_daily_m, th03_daily_f |
| th04_transport | 交通出行 | th04_transport_m, th04_transport_f |
| th05_housing | 住房家居 | th05_housing_m, th05_housing_f |
| th06_health | 健康医疗 | th06_health_m, th06_health_f |
| th07_work | 工作学习 | th07_work_m, th07_work_f |
| th08_leisure | 休闲活动 | th08_leisure_m, th08_leisure_f |

性别：`m` = 阳性 (le), `f` = 阴性 (la)

## 词条格式

每个词条是一个数组，包含4个元素：

```json
[法语词组, 法语短语, 词性数组, 英文翻译数组]
```

### 示例

```json
["le père", "aimer le père", ["v", "NaN", "n"], ["love", "NaN", "father"]]
```

### 字段说明

| 字段 | 说明 | 示例 |
|------|------|------|
| 法语词组 | 带定冠词的名词 | `"le père"`, `"la mère"` |
| 法语短语 | 动词+名词结构 | `"aimer le père"` |
| 词性数组 | 每个词的词性 | `["v", "NaN", "n"]` |
| 英文翻译 | 对应英文 | `["love", "NaN", "father"]` |

### 词性标记

| 标记 | 含义 |
|------|------|
| v | 动词 |
| n | 名词 |
| adj | 形容词 |
| NaN | 冠词/介词等功能词 |

## 注意事项

1. 阳性名词使用 `le` 开头，阴性名词使用 `la` 开头
2. 词性数组和英文翻译数组长度必须与短语单词数一致
3. 新增词条前请对照 `base.json` 避免重复
4. 保持 A2 级别难度，使用常见词汇
