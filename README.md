# ptlearn

## Development Setup

为了在本地运行本项目及相关的 Python 工具，你需要进行以下配置：

### 1. 配置文件说明
项目根目录下包含一些涉及本地路径的配置文件，通过 `.gitignore` 进行了忽略以防止泄露个人路径。
- **config.py**: 请从 `config.py.example` 复制一份并命名为 `config.py`，然后修改其中的 `AUDIO_PATH` 等路径为你的本地实际存储路径。

### 2. 环境变量
如果根目录下存在 `.env` 文件，请确保其包含必要的 API 密钥（如果有）。

---

## Session Generation Logic

项目的 Session（学习会话）生成主要由 `SRSContext.tsx` 调用 `SRSAlgorithm.ts` 中的纯函数 `generate_session` 完成。其逻辑受以下四个核心因素影响：

### 1. 触发时机与驱动变量
Session 不是持久化的，而是按需实时生成的。生成逻辑在以下情况触发：
- **首次进入模块**：当 `ModuleVocab` 或 `ModuleChat` 挂载时，若 `sessionQueue` 为空，则触发 `refreshSession`。
- **手动调整目标**：用户在设置中修改 `dailyGoal`（每日目标）时。
- **当前任务完成**：当前 Queue 消耗殆尽。
- **时间旅行 (Debug)**：在调试模式下调整虚拟时间（`timeOffset`）后。
```tsx
# refresh有catch防止报错
useEffect(() => {
  if ((!contextQueue || contextQueue.length === 0) && localQueue.length === 0) {
    refreshSession(fullVocab, Number(dailyGoal) || 6).catch(() => {});
  }
}, [fullVocab, dailyGoal]);
```

### 2. 受影响的维度与逻辑规则

| 影响因素 | 变量流动与逻辑处理 |
| :--- | :--- |
| **复习权重 (Due Reviews)** | 函数 `isDue` 根据 `lastDate + intervals[level]` 计算是否到期。逻辑：`VirtualNow >= NextReviewDate`。 |
| **复习上限 (Review Cap)** | 由 `DEBUG_MODE` 变量控制。若为 `true`，复习量可达 `dailyGoal`；若为 `false`，复习量限制为 `Math.ceil(dailyGoal / 2)`，确保新词学习比例。 |
| **新词填充 (New Items)** | 逻辑：`session = [...due_items.slice(0, cap), ...new_items].slice(0, dailyGoal)`。优先满足复习项，不足部分从 `level: 0` 的语料中按索引顺序填充。 |
| **遗忘与黄金窗口** | 在 `calculateProgress` 中：若距离上次学习超过 `targetInterval + 7` 天，会被视为“遗忘重置”回 L1；若在窗口内成功，则 `level + 1`。 |

---

## Capacitor Preferences(`StorageAdapter.ts`)

项目通过  封装了  接口，实现跨平台的轻量级数据持久化。

### 1. 写入的数据内容
- `vocab_srs_records`: 词汇学习记录数组。包含 `id`, `level`, `lastDate`。
- `chat_srs_records`: 对话学习记录数组。
- `app_settings`: 用户配置（如 `dailyGoal`, `theme` 等）。

### 2. 写入时机与位置
- **写入位置**: `SharedPreferences`
- **数据流向**:
  - **触发点**: 在 `ModuleVocab.tsx` 中，每完成一个单词的最后一个 Step，调用 `processResult`。
  - **持久化路径**: `processResult (Module)` -> `processResult (Context)` -> `STORAGE.write (Adapter)` -> `Preferences.set (Native)`。



## initMigration(`SRSContext.tsx`) Update Protection
确保版本更新或代码逻辑变更时，用户本地的学习进度不被默认语料（Asset）覆盖。

### 1. 核心保证逻辑
- **优先检测模式（Check-Before-Write）**: 在 `SRSProvider` 挂载时，`ensureKey` 函数会首先执行 `Preferences.get({ key })`。
- **逻辑分叉**:
  - **已有用户 (Existing User)**: 如果 `Preferences` 返回的内容是有效数组且长度 > 0，则直接跳过外部资源的 fetch 操作。此时，新版本的语料（JSON）会通过 `generateSession` 的逻辑与本地旧 SRS 记录进行 ID 匹配，保留 `level` 和 `lastDate`。
  - **全新安装 (Fresh Install)**: 仅当 `Preferences` 和物理 Storage 均为空时，程序才会获取 `/assets/init/xxx_init.json` 并通过数据映射生成初始记录。

### 2. 数据结构弹性
即使开发者在初始化语料中增加了新单词，由于 ID 匹配逻辑是 `pool.map(item => merge(item, localRecord))`，新单词会自动以 `level: 0` 加入列表，而旧单词进度因 ID 匹配成功而得到保留。

> [!IMPORTANT]
> **技术关键点**：数据记录（Record）和静态语料（Asset）是**完全解耦的**。Record 仅存储状态（Level/Date），不存储单词本身的音、形、意。这保证了语料文件的大规模更新（如修复翻译错误）不会干扰用户的学习状态。

## SRS RULES
### 等级间隔配置
```typescript
DEFAULT_INTERVALS = [0, 1, 3, 7, 14, 30, 90] // 天数
```

| 当前等级 | 下次复习间隔 (天) | 训练模式 (Chat) | 训练模式 (Vocab) |
|---------|-----------------|----------------|----------------|
| L0      | 0               | 新词 Scramble 答句 | 学习所有内容 (main + attr + subCore) |
| L1      | 1               | Scramble 答句 | 学习所有内容 (main + attr + subCore) |
| L2      | 3               | 填空答句 (Gap Fill) | 学习所有内容 (main + attr + subCore) |
| L3      | 7               | Scramble 问句 (Blind) | 仅学习 main 与 subCore |
| L4      | 14              | 默写问句 (Dictation) | 仅学习 main 与 subCore |
| L5      | 30              | 默写问句答句 | 仅学习 subCore |
| L6      | 已掌握      | 不学习 | 不学习 |

### 升级与降级规则

#### 判定条件
- main 答对即成功，没有 main（即处于 L5 状态）时 subCore 答对就成功[?]

#### 升级逻辑
```
如果成功:
  计算 daysElapsed = 今天距离 lastDate 的天数
  获取 targetInterval = intervals[currentLevel]
  
  if daysElapsed <= targetInterval + 7:
    → 晋级：level = min(currentLevel + 1, 6)
    → 在黄金复习窗口内，记忆牢固
  else:
    → 重置到 L1
    → 遗忘时间过长，需重新巩固
    
如果失败:
  → 等级保持不变（L0 除外）
  → 特殊情况：L0 首次答错 → 晋级到 L1（记录首次接触）
  → lastDate 更新为今天
```

### 选取规则
1. **复习项上限**: `Math.ceil(dailyGoal / 2)`
   - 例如 dailyGoal=6 → 最多 3 个复习
2. **复习筛选条件**:
   - `level > 0 && level < 6` (排除新词和已掌握)
   - `isDue(item, today)` (当前日期 >= lastDate + intervals[level])
3. **复习排序**: 按 `lastDate` 升序 (最早的优先)
4. **新词填充**: 剩余名额用 level=0 的新词按顺序填充
5. **总数**: 最终队列不超过 `dailyGoal`

## UI Buffer
建立一个mirror`contextQueue`的`localQueue`，仅在会话开始或手动刷新时初始化，随组件销毁而重置
`processResult`被触发会使得`ContextQueue`立即减少一长度（这会导致当前页面的 queueIndex 指向的数据瞬间变掉，产生非常难受的“列表自动向后顶”的 UI 抖动。）
防止React渲染的瞬间重绘使得索引错位