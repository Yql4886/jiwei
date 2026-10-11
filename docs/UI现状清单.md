# 积微 · 前端 UI 现状清单（事实性）

范围：`client/src` 下 20 个页面 + 13 个组件（共 33 个目标文件），不读 node_modules。
产出日期：本次审计。所有结论均标注 `文件:行号`。**只报告代码里真实存在的东西，不含建议。**

补充事实（审计前置）：
- 工程**不是 git 仓库**（`G:\专注计时器习惯追踪器` 下无 `.git`），无法用 diff 判断新旧。
- 三个 CSS 文件在 `main.tsx:6-8` 按 `theme.css` → `glass.css` → `layout.css` 顺序全局引入，**没有 CSS Modules、没有 styled-components、没有 Tailwind**。全仓 grep `skeleton|shimmer|骨架` = **0 命中**。
- `main.tsx:12` 有一个外层 `ErrorBoundary title="积微启动失败"`，`App.tsx:139` 有内层 `ErrorBoundary key={location.pathname} title="这个页面没能正常显示"` —— 两层。

---

## 0. 全局骨架（App.tsx，所有页面共享）

`App.tsx:126-177`：

```
<div className="app-shell">
  <header className="app-header">            // sticky，见 layout.css:21-30
    <Link to="/" className="brand">…Sprout…积微</Link>
    <Link to="/settings" className="icon-button" aria-label="设置">…</Link>
  </header>
  <main className="app-main">
    <ErrorBoundary key={location.pathname} title="这个页面没能正常显示">
      <Suspense fallback={<div className="app-loading"><Sprout stage={1} size={64} /></div>}>
        <Routes>…</Routes>
      </Suspense>
    </ErrorBoundary>
  </main>
  <BottomNav />
  <ReminderBanner />
  {toast && <div className="toast">{toast}</div>}
</div>
```

- **sticky header 是全局唯一的**：`layout.css:21-30` `.app-header{position:sticky;top:0;z-index:40;padding:calc(10px + env(safe-area-inset-top)) 16px 8px}`。各页面自己**没有**再渲染 sticky header，例外是考试页用了独立的 sticky 条 `.exam-bar`（`layout.css:1511-1519`）。
- 页面切换用 `React.lazy` 分包（`App.tsx:16-34`），首屏只同步引入 `TodayPage`（`App.tsx:11`）；Suspense fallback **只有 `Sprout` + 无文字**（`App.tsx:142-145`）。
- 全局 loading 只在习惯数据未就绪时出现且**带文案**：`App.tsx:117-124` → `Sprout stage={1} size={72}` + `<p>积微正在发芽…</p>`。
- Toast 是裸 `<div className="toast">`（`App.tsx:175`），**无 `role="status"` / 无 `aria-live`**。
- 提醒横幅 `App.tsx:99-108`，文案 `'刚错过打卡提醒，现在补上'` / `'到打卡时间了'`（`App.tsx:103`），按钮 `知道了（还有 N 条）` / `知道了`（`App.tsx:106`），按钮**无 aria-label**。

---

## 1. 路由与层级（App.tsx:147-169）

| 路径 | 组件 | 层级 |
|---|---|---|
| `/` | TodayPage | 一级（底部导航） |
| `/run` | RunPage | 一级 |
| `/run/live` | RunLivePage | 二级（`?plan=xxx` 查参） |
| `/run/history` | RunHistoryPage | 二级 |
| `/run/:id` | RunDetailPage | 二级/三级 |
| `/english` | EnglishHomePage | 一级 |
| `/english/dict` | DictPage | 二级 |
| `/english/exam` | ExamListPage | 二级 |
| `/english/exam/:paperId` | ExamTakePage | 三级 |
| `/english/attempt/:id` | AttemptResultPage | 四级 |
| `/english/ielts` | IeltsHomePage | 二级 |
| `/english/ielts/reading\|listening\|writing\|speaking` | 四个技能页 | 三级 |
| `/english/ielts/attempt/:id` | IeltsAttemptPage | 四级 |
| `/timer` | TimerPage | 一级入口（导航内不在底栏） |
| `/habits` | HabitsPage | 一级 |
| `/stats` | StatsPage | 一级 |
| `/settings` | SettingsPage | 二级（顶栏右侧图标进） |
| `*` | `<Navigate to="/" replace />` | `App.tsx:168` |

**返回方式只有两种，没有 `navigate(-1)` 一处都没有**：

1. **`<Link to="父路径">` 显式返回**（14 处，全部套 `.run-back` 小返回条）：
   - 回 `/run`：`RunHistoryPage.tsx:41`、`RunDetailPage.tsx:73`
   - 回 `/english`：`DictPage.tsx:164`、`ExamListPage.tsx:66`、`IeltsHomePage.tsx:65`
   - 回 `/english/exam`：`ExamTakePage.tsx:155`、`AttemptResultPage.tsx:98`
   - 回 `/english/ielts`：`IeltsWritingPage.tsx:84`、`IeltsSpeakingPage.tsx:127`、`IeltsAttemptPage.tsx:79`、`IeltsObjectiveRunner.tsx:95`（`to={backTo}`，由调用方传 `/english/ielts`）
   - 另有底部大按钮式返回：`AttemptResultPage.tsx:176`（`返回模考列表`）、`IeltsAttemptPage.tsx:144`（`返回雅思模考`）
2. **`navigate(路径, {replace:true})` 提交后跳转**（全部是 `replace`，无 `-1`）：
   - `RunLivePage.tsx:83` `navigate(\`/run/${data.run.id}\`, { replace: true })`
   - `RunLivePage.tsx:343` `navigate('/run')`（放弃本次，**无 replace**）
   - `ExamTakePage.tsx:129` `navigate(\`/english/attempt/${data.attempt.id}\`, { replace: true })`
   - `AttemptResultPage.tsx:49` `navigate('/english/exam', { replace: true })`
   - `IeltsWritingPage.tsx:72` / `IeltsSpeakingPage.tsx:113` / `IeltsObjectiveRunner.tsx:83` → `navigate(\`/english/ielts/attempt/${id}\`, {replace:true})`
   - `IeltsAttemptPage.tsx:35` `navigate('/english/ielts', { replace: true })`

**`.run-back` 被复用到所有层级**，包括英语/雅思页（命名与用途已不一致）：`layout.css:1163-1171`。
**未做浏览器返回键/手势处理**；`RunLivePage.tsx:45-53` 只在跑步中挂 `beforeunload` 阻止误关。

---

## 2. 加载 / 空 / 错误态（现状）

### 2.1 全仓无骨架屏
grep `skeleton|shimmer|骨架` → 0 命中。加载态共有 4 种写法：

| 写法 | 位置 |
|---|---|
| `<p className="muted">加载中…</p>` | `RunPage.tsx:120`、`RunHistoryPage.tsx:53`、`RunDetailPage.tsx:54`、`ExamListPage.tsx:79`、`ExamTakePage.tsx:136`、`AttemptResultPage.tsx:79`、`IeltsHomePage.tsx:76`、`IeltsAttemptPage.tsx:62`、`IeltsReadingPage.tsx:26`、`IeltsListeningPage.tsx:26`、`IeltsWritingPage.tsx:79`、`IeltsSpeakingPage.tsx:120`、`EnglishHomePage.tsx:109` |
| 全屏 Sprout + 文案 `积微正在发芽…` | `App.tsx:117-124`（仅习惯全局数据） |
| 全屏 Sprout 无文案 | `App.tsx:142-145`（Suspense 分包 fallback） |
| 无加载态 | `TodayPage`（直接用全局 habits）、`DictPage`（有无结果全靠 `result &&`）、`SettingsPage`、`StatsPage`（失败即静默归零） |

注意 `RunDetailPage.tsx:54`、`ExamTakePage.tsx:136`、`AttemptResultPage.tsx:79`、`IeltsAttemptPage.tsx:62`、`IeltsWritingPage.tsx:79`、`IeltsSpeakingPage.tsx:120` 的 `if (loading) return <p className="muted">加载中…</p>;` —— **不在 `.page` 容器内**，`.page` 的 `gap:20px` 与 `.app-main` 的内边距仍生效，但缺少页面级结构。
`IeltsReadingPage.tsx:26` / `IeltsListeningPage.tsx:26` 用 `if (!test)` 同时兼任「加载中」与「加载失败」——失败只弹 toast（`:19` `阅读题库加载失败`），页面永久停在「加载中…」。

### 2.2 空态文案（原样引用）

| 文件:行 | 文案 |
|---|---|
| `TodayPage.tsx:86` | `还没有习惯，先添加一个吧`（配 `<Sprout stage={0} size={64} />` + `添加习惯` 按钮，`:84-88`） |
| `RunPage.tsx:123` | `还没有跑步记录，点上面的按钮开始第一次吧` |
| `RunHistoryPage.tsx:56` | `还没有跑步记录` + `开始第一次跑步` 按钮（`:57`） |
| `RunDetailPage.tsx:59` | `找不到这条记录` + `回到跑步`（`:60`） |
| `ExamTakePage.tsx:141` | `找不到这套试卷` + `回到模考列表`（`:142`） |
| `AttemptResultPage.tsx:84` | `找不到这份成绩` + `回到模考列表`（`:85`） |
| `IeltsAttemptPage.tsx:67` | `找不到这条记录` + `回到雅思模考`（`:68`） |
| `HabitsPage.tsx:145` | `还没有习惯，新建一个或从模板添加。`（纯 `<p className="muted">`，无插图无按钮） |
| `ExamListPage.tsx:104` | `还没有记录，做完一套就会出现在这里。` |
| `IeltsHomePage.tsx:144` | `还没有记录，做完阅读或听力就会出现在这里。` |
| `StatsPage.tsx:157` | `还没有连续记录，从今天开始打卡吧。`（条件 `habits.length > 0 && streaks.length === 0`，`:156`） |
| `DictPage.tsx:282` | `查词后点书签图标就能加进来，这里可以记录掌握程度。` |
| `DictPage.tsx:252-255` | `没查到 <strong>{term}</strong>。` + `本地词库和联网兜底都没有这个词，试试原形或换个拼写。` / `本地没有这个词；在 .env 里设置 DICT_ONLINE=true（默认开）可以联网兜底。` |
| `RunLivePage.tsx:85` / `RouteMap.tsx:85` | `等待定位…` / `轨迹点还太少` |
| `SplitList.tsx:14` | 默认 `跑满 1 公里后自动记一段`；`RunDetailPage.tsx:150` 覆盖为 `这次跑步没有分段数据` |
| `IeltsHomePage.tsx:137` | `overview` 为空时渲染 `null`（**整段静默消失**） |
| `StatsPage.tsx` | 热力图失败 `setHeatmap([])`（`:47`）、专注失败 `setFocus(null)`（`:32`），页面显示 0/`0 分钟`，**无任何提示** |

空态容器统一用 `.empty-state`（`layout.css:150-158`，flex column + `text-align:center`），但**只有 TodayPage/RunPage/RunHistoryPage/RunDetailPage/ExamTakePage/AttemptResultPage/IeltsAttemptPage 用了**，其余用裸 `<p className="muted">`。

### 2.3 错误态

- **错误只在 toast 里**，页面不留痕迹：`RunPage.tsx:34` `跑步数据加载失败`、`RunHistoryPage.tsx:28` `记录加载失败`、`RunDetailPage.tsx:31` `记录不存在或已被删除`、`ExamListPage.tsx:53` `模考数据加载失败`、`ExamTakePage.tsx:74` `试卷不存在`、`AttemptResultPage.tsx:69` `成绩记录不存在`、`IeltsHomePage.tsx:52` `雅思题库加载失败`、`IeltsAttemptPage.tsx:52` `记录不存在`、`DictPage.tsx:58` `词典数据加载失败`、`EnglishHomePage.tsx:19` **`.catch(() => undefined)` 完全静默**。
- 行内错误样式只有三类：`.error-text`（`glass.css:496-499`）、`.success-text`（`glass.css:501-504`）、`.muted`（`glass.css:506-509`）。
- **ErrorBoundary 兜底页**（`ErrorBoundary.tsx:36-58`）：`出了点问题`(eyebrow) / `<h1>{title ?? '这个页面没能正常显示'}</h1>` / `错误已记录。你的数据存在本机数据库里，不会因为这次异常丢失；可以先试着重试。` / `<p className="error-text">{error.message || '未知错误'}</p>` / 按钮 `重试当前页`（`:47`）、`回到今日页`（`:53`，用 `window.location.assign('/')` 整页刷新而非路由跳转）。
- 跑步保存失败有**本机草稿卡片** `.draft-box`（`RunLivePage.tsx:131-160`，样式 `layout.css:845-858`，虚线 `#e05252` 硬编码颜色），文案 `有 1 条未保存的跑步`、`保存失败，已暂存到本机，可稍后重试`（`:90`）、`上次保存失败：{saveError}` + `这条记录已暂存在本机，可以直接重试，不会丢轨迹。`（`:330-334`）。

---

## 3. 提交类按钮的进行中文案（逐个核对）

**结论：进行中文案共 10 处，全部与 `disabled` 同时生效；另有 1 处（HabitsPage 保存）只有 disabled、没有进行中文案。**

| 文件:行 | 常态文案 | 进行中文案 | disabled | 驱动变量 |
|---|---|---|---|---|
| `HabitsPage.tsx:361-363` | `保存` | **无（始终显示"保存"）** | ✅ `disabled={saving \|\| !form.name.trim()}` | `saving` (`:43`) |
| `DictPage.tsx:178-181` | `查询` | `查询中`（**无省略号**） | ✅ `disabled={searching}` | `searching` (`:32`) |
| `DictPage.tsx:373-375` | `开始导入` | `导入中…` | ✅ `disabled={importing}` | `importing` (`:40`) |
| `RunLivePage.tsx:142-148` | `重试保存` | `保存中…` | ✅ `disabled={saving}` | `saving` (`:33`) |
| `RunLivePage.tsx:348-350` | `保存记录` / `重试保存` | `保存中…` | ✅ `disabled={saving \|\| !result}` | `saving` |
| `RunDetailPage.tsx:154-157` | `删除这次记录` | `删除中…` | ✅ `disabled={deleting}` | `deleting` (`:20`) |
| `AttemptResultPage.tsx:171-174` | `删除这份成绩` | `删除中…` | ✅ `disabled={deleting}` | `deleting` (`:41`) |
| `IeltsAttemptPage.tsx:139-142` | `删除这条记录` | `删除中…` | ✅ `disabled={deleting}` | `deleting` (`:27`) |
| `ExamTakePage.tsx:331-337` | `确认交卷` | `交卷中…` | ✅ `disabled={submitting}` | `submitting` (`:43`) |
| `IeltsObjectiveRunner.tsx:183-185` | `确认交卷` | `交卷中…` | ✅ `disabled={submitting}` | `submitting` (`:49`) |
| `IeltsWritingPage.tsx:239-241` | `确认记录` | `记录中…` | ✅ `disabled={submitting}` | `submitting` (`:27`) |
| `IeltsSpeakingPage.tsx:322-324` | `确认记录` | `记录中…` | ✅ `disabled={submitting}` | `submitting` (`:28`) |
| `ConfirmDialog.tsx:38-44` | `确认删除`（默认，`:24`） | `处理中…` | ✅ `disabled={busy}` | `busy` prop |

**没有 `disabled` 的提交入口（只靠 toast）**：
- `HabitsPage.tsx:179` 模板卡片 `useTemplate` 期间无任何 pending 表现（`:117-124`）。
- `DictPage.tsx:100-108` `addToBook`、`:110-118` `setMastery`、`:120-128` `removeItem` 全无 pending 态。
- `TodayPage.tsx:95-122` 打卡行按钮立即调用、无 pending 态，失败才 toast `操作失败，请稍后再试`（`:39`）。
- `IeltsHomePage.tsx:167-173`、`ExamListPage.tsx:122-128` 删除图标按钮不带 busy（busy 在弹层里）。
- `TimerPage.tsx:225` `applyCustom` 内部 `await upsert(...)`，按钮本身不禁用。
- `RunLivePage.tsx:162-168` `开始跑步` 无 pending 态。

**附带事实**：全仓只有 `HabitsPage.tsx:73` 一处 `if (!form.name.trim()) return;` 前置校验，其余提交按钮靠 `disabled` 或后端报错。
`IeltsWritingPage.tsx:54-56` 字数不足时**先 toast 再继续提交**（不阻断）。
`IeltsSpeakingPage.tsx:249` 下载用的是 `<a className="btn btn-ghost btn-small" download>`，不是 button。

---

## 4. 无障碍现状（精确计数）

**按文件统计 `<button` 数量与 `aria-label` 数量（正则实测）**：

| 文件 | `<button>` | 带 `aria-label` | 覆盖 |
|---|---:|---:|---:|
| TodayPage.tsx | 1 | 0 | 0% |
| TimerPage.tsx | 6 | 2 | 33% |
| RunPage.tsx | 0 | 0 | — |
| RunLivePage.tsx | 9 | 0 | **0%** |
| RunDetailPage.tsx | 1 | 0 | 0% |
| RunHistoryPage.tsx | 0 | 0 | — |
| EnglishHomePage.tsx | 0 | 0 | — |
| DictPage.tsx | 14 | 5 | 36% |
| ExamListPage.tsx | 1 | 1 | 100% |
| ExamTakePage.tsx | 3 | 0 | 0% |
| AttemptResultPage.tsx | 1 | 0 | 0% |
| IeltsHomePage.tsx | 1 | 1 | 100% |
| IeltsReadingPage.tsx | 0 | 0 | — |
| IeltsListeningPage.tsx | 0 | 0 | — |
| IeltsWritingPage.tsx | 5 | 0 | **0%** |
| IeltsSpeakingPage.tsx | 11 | 0 | **0%** |
| IeltsAttemptPage.tsx | 1 | 0 | 0% |
| HabitsPage.tsx | 15 | 2 | 13% |
| StatsPage.tsx | 2 | 2 | 100% |
| SettingsPage.tsx | 3 | 0 | **0%** |
| BottomNav.tsx | 0 | 0 | —（用 `NavLink`） |
| BottomSheet.tsx | 1 | 1 | 100% |
| ConfirmDialog.tsx | 2 | 0 | 0% |
| ErrorBoundary.tsx | 2 | 0 | 0% |
| Heatmap.tsx | 0 | 0 | — |
| ProgressRing.tsx | 0 | 0 | — |
| BarChart.tsx | 0 | 0 | — |
| RouteMap.tsx | 0 | 1（在 `<svg>` 上） | — |
| SplitList.tsx | 0 | 0 | — |
| QuestionReview.tsx | 0 | 0 | — |
| QuizQuestions.tsx | 1 | 0 | 0% |
| Sprout.tsx | 0 | 1（`aria-hidden`） | — |
| IeltsObjectiveRunner.tsx | 3 | 0 | 0% |
| **合计** | **83** | **15** | **18%** |

**15 个 aria-label 的确切位置**：
`App.tsx:133`（设置）、`TimerPage.tsx:223`（自定义专注分钟数，在 `<input>` 上）、`TimerPage.tsx:262`（重置）、`DictPage.tsx:212`（朗读）、`:218`（加入生词本）、`:293`（朗读）、`:299`（移除）、`:377`（清空）、`HabitsPage.tsx:161`（编辑）、`:164`（删除）、`ExamListPage.tsx:124`（删除这份成绩）、`IeltsHomePage.tsx:169`（删除这条练习记录）、`StatsPage.tsx:98`（上一月）、`:102`（下一月）、`BottomSheet.tsx:19`（关闭）。
另有两个非 button 的：`RouteMap.tsx:92` `role="img" aria-label="跑步轨迹"`、`Sprout.tsx:9` `aria-hidden="true"`。

**其余全仓 ARIA 事实**：
- grep `aria-` 在所有 TSX 中共 20 处 = 上述 15 个 aria-label + `RouteMap.tsx:92` 的 `role="img"` + `Sprout.tsx:9` 的 `aria-hidden` + …（无 `aria-live`、无 `aria-modal`、无 `aria-labelledby`、无 `aria-pressed`、无 `aria-checked`、无 `aria-expanded`、无 `aria-current`）。
- **无 `aria-live`**：`App.tsx:175` 的 toast、所有 `加载中…`、所有错误文案都不会被读屏播报。
- **图标按钮缺 aria-label 的具体清单**（无可见文字，仅图标）：
  - `RunLivePage.tsx:260`（暂停）、`:266`（继续）、`:271`（结束）——**有可见文字，不算 icon-only**；该文件 9 个按钮其实都有文字，0 aria-label 属"文字够用"。
  - `IeltsWritingPage.tsx:182-185` `section-link` 里有 `对照查看/收起` 文字 + `Eye` 图标。
  - `IeltsSpeakingPage.tsx:185/188` 计时按钮、`:236/241` 录音按钮、`:138/141/144` 分段按钮均有文字。
  - `QuizQuestions.tsx:30-37` 选项按钮含选项文字，但**无 `aria-pressed`/`role="radio"`**，选中态只靠 `className="chosen"`（`:32`）。
  - `HabitsPage.tsx:209-217` 图标选择器按钮内容只有 emoji，**无 aria-label**；`:224-244` 频率 segmented、`:274-288` 星期按钮（`周一周二…`）、`:252-263`/`:296-321` stepper 的 `−/+` 按钮均无 aria-label。
  - `SettingsPage.tsx:30-49` 三个主题按钮之一是纯 `浅色` 文字（有文字）。
- **`<label>` 用法**：表单字段普遍用 `<label className="field"><span>标签</span><input/></label>` 包裹（`TimerPage.tsx:269-302`、`HabitsPage.tsx:190-203`、`ExamTakePage.tsx:312-326`、`RunLivePage.tsx:311-325`、`IeltsWritingPage.tsx:220-234`、`IeltsSpeakingPage.tsx:303-317`），包裹式关联，**没有 `htmlFor`/`id` 配对**。
  `HabitsPage.tsx:335-342` 的开关：`<label className="switch"><input type="checkbox"/><span/></label>`，**无文字标签、无 aria-label**。
- **标题层级**：`<h1>` 只在 `TodayPage.tsx:49`、`TimerPage.tsx`（无）、`RunPage.tsx:60`、`RunLivePage.tsx:110`、`RunDetailPage.tsx:77`、`RunHistoryPage.tsx:45`、`DictPage.tsx:207`、`ExamListPage.tsx:70`、`ExamTakePage`（无 h1）、`AttemptResultPage.tsx:102`、`IeltsHomePage.tsx:69`、`IeltsAttemptPage.tsx:83`、`ErrorBoundary.tsx:40`。**StatsPage / SettingsPage / HabitsPage / IeltsWritingPage / IeltsSpeakingPage / IeltsReadingPage / IeltsListeningPage / EnglishHomePage(:29 有 h1) 没有 h1**；BottomSheet 标题固定 `<h2>`（`BottomSheet.tsx:18`）。

**图标来源（全仓混合三种）**：
1. **lucide-react**（主力）。各文件 import 清单：
   - `App.tsx:3` Bell, Settings
   - `TodayPage.tsx:3` Bell, Check, Flame, Plus, Timer
   - `TimerPage.tsx:2` Pause, Play, RotateCcw
   - `RunPage.tsx:3` Activity, ChevronRight, Flame, Play, Timer
   - `RunLivePage.tsx:3` Check, Pause, Play, Square
   - `RunHistoryPage.tsx:3` ArrowLeft, Flame
   - `RunDetailPage.tsx:3` ArrowLeft, Trash2
   - `DictPage.tsx:3` ArrowLeft, BookmarkPlus, Search, Trash2, Upload, Volume2, X
   - `ExamListPage.tsx:3` ArrowLeft, ClipboardList, Clock, Trash2
   - `ExamTakePage.tsx:3` ArrowLeft, ClipboardCheck
   - `AttemptResultPage.tsx:3` ArrowLeft, RotateCcw, Trash2
   - `IeltsHomePage.tsx:3` ArrowLeft, BookOpen, Headphones, Mic, PenLine, Trash2
   - `IeltsWritingPage.tsx:3` ArrowLeft, ClipboardCheck, Eye
   - `IeltsSpeakingPage.tsx:3` ArrowLeft, ClipboardCheck, Download, Mic, Square
   - `IeltsAttemptPage.tsx:3` ArrowLeft, Trash2
   - `HabitsPage.tsx:2` Pencil, Plus, Trash2
   - `StatsPage.tsx:2` ChevronLeft, ChevronRight
   - `SettingsPage.tsx:1` HardDrive, Moon, Sun, User
   - `BottomNav.tsx:1` ChartColumn, Footprints, Languages, ListChecks, Sun
   - `BottomSheet.tsx:1` X
   - `IeltsObjectiveRunner.tsx:3` ArrowLeft, ClipboardCheck
2. **内联 SVG（手写）**：`Sprout.tsx:9-16`（pot/stem/leaf/bloom 四个 path/circle）、`ProgressRing.tsx:23-43`（两个 `<circle>`）、`RouteMap.tsx:92-119`（`<rect>`+`<line>`×n 或 `<polyline>`+两个端点 `<circle>`）。
3. **emoji（作为内容/数据）**：
   - `HabitsPage.tsx:12` `const ICONS = ['🌱','💧','📖','🏃','🧘','✍️','🗣️','🌙','📵','🎯','🍎','🧠']`（12 个，图标选择器 + 默认 `🌱` `:29`）
   - 渲染处 `TodayPage.tsx:100`、`HabitsPage.tsx:150/180`、`StatsPage.tsx:123/151`（`.habit-icon`/`.ring-emoji`/`.template-icon`），另有 `RunLivePage`/`ExamTakePage`/`IeltsWritingPage`/`IeltsSpeakingPage` 的习惯下拉里 `{habit.icon} {habit.name}`。
   - 也就是 **habit 图标是数据库里的 emoji 字符串，用 `font-size`（`.habit-icon{font-size:24px}` `layout.css:184-188`、`.ring-emoji{font-size:22px}` `:570-572`）放大，不随 SVG 尺寸系统走**。

---

## 5. 关键尺寸：写死的 px / max-width / safe-area

**全仓 `<style>` 内联样式共 9 处，全部是动态值（无一处写死 px）**：

| 位置 | 值 |
|---|---|
| `BarChart.tsx:14` | `style={{ height: \`${Math.max(4, (d.value/max)*100)}%\` }}` |
| `ProgressRing.tsx:22` | `style={{ width: size, height: size }}`（size 来自 prop，默认 84 `:11`） |
| `RouteMap.tsx:84` | `style={{ height }}`（默认 200 `:19`） |
| `SplitList.tsx:39` | `style={{ width: \`${width}%\`, background: paceColor(...) }}` |
| `RunDetailPage.tsx:129/133/137` | `style={{ background: '#2f9e6f' / '#4c9bd6' / '#d9853a' }}`（硬编码十六进制，绕过设计令牌） |
| `RunLivePage.tsx:189/245` | `style={{ width: \`${...*100}%\` }}` |

**写死的尺寸全在 CSS 里，且基本全是 px（不随字体缩放）**，值得注意的硬约束：

- 容器宽度：`.app-shell{max-width:480px}` `layout.css:7`；`.sheet{max-width:520px; max-height:88dvh}` `glass.css:322-333`；`.bottom-nav{max-width:456px; width:calc(100% - 24px)}` `glass.css:372-373`；`.reminder-banner{max-width:456px}` `glass.css:440-441`；`.toast{max-width:86vw}` `glass.css:410`。
- **按钮/控件高度全部写死**：`.btn{height:44px}` `glass.css:20`、`.btn-small{height:36px}` `:62`、`.btn-large{height:52px;min-width:128px}` `:68-72`、`.btn-icon{width:44px}` `:74-78`、`.icon-button{36px}` `:80-93`、`.chip{height:34px}` `:101-112`、`.segmented button{height:36px}` `glass.css:131-143`、`.input{height:44px}` `:165-175`、`.switch{48px×28px}` `:191-197`、`.check-circle{34px}` `:268-279`、`.stepper button{38px}` `:294-302`、`.weekday-picker button{38px}` `layout.css:431-439`、`.phase-tabs button{height:32px}` `layout.css:277-284`、`.focus-quick{height:38px}` `layout.css:136-148`、`.streak-chip{height:24px}` `layout.css:222-234`、`.custom-minutes{width:64px;height:34px}` `layout.css:254-259`。
- **字体全是 px**（theme.css 的 `--font` 之外没有任何 rem）：`body{font-size:15px}` `theme.css:92`，此后所有字号为 10px~52px 的裸 px（如 `.timer-time{font-size:52px}` `layout.css:293`、`.run-hero-head h1{font-size:32px}` `:739`、`.score-main strong{font-size:30px}` `:1798`、`.nav-item{font-size:10.5px}` `glass.css:392`、`.bar-label{font-size:10px}` `layout.css:627`）。**用户调大浏览器默认字号时，除 body 外几乎不放大。**
- 固定文本域高度：`.dict-import-text{height:160px}` `layout.css:1448-1455`、`.essay-input{height:220px}` `:1752-1757`、`.bar-chart{height:150px}` `:592-597`。
- 固定单元格：`.heatmap-cell{aspect-ratio:1}` `layout.css:520-523`（随列宽缩放）、`.heatmap-scale .heatmap-cell{width:12px}` `:551-554`（写死 12px）、`.round-dots span{8px}` `:312-318`、`.split-name{width:72px}` `:1112-1116`、`.split-row strong{min-width:58px}` `:1132-1137`、`.quiz-index`/`.quiz-option-key{min-width/width:22px;height:22px}` `:1600-1612`、`:1660-1672`、`.profile-avatar{52px}` `:655-665`、`.run-list-icon{36px}` `:876-886`。
- **滚动容器**：`.stage-preview{max-height:260px;overflow-y:auto}` `layout.css:906-913`；`.table-wrap{overflow-x:auto}` `:1807-1812`（数据表 `.data-table th/td{white-space:nowrap}` `:1820-1826`，窄屏靠横向滚动）；`.sheet{overflow-y:auto}` `glass.css:326`。

**`env(safe-area-inset-*)` 使用情况（全仓共 8 处，全在 CSS，TSX 里 0 处）**：

| 位置 | 用途 |
|---|---|
| `layout.css:28` | `.app-header` padding-top `calc(10px + env(safe-area-inset-top))` |
| `layout.css:42` | `.app-main` padding-bottom `calc(110px + env(safe-area-inset-bottom))` |
| `layout.css:1513` | `.exam-bar` sticky `top: calc(48px + env(safe-area-inset-top))`（**48px 是硬编码的 app-header 高度假设**） |
| `layout.css:1538` | `.exam-actions` sticky `bottom: calc(84px + env(safe-area-inset-bottom))`（84px 同理） |
| `glass.css:327` | `.sheet` padding-bottom |
| `glass.css:369` | `.bottom-nav` `bottom: max(10px, env(safe-area-inset-bottom))` |
| `glass.css:407` | `.toast` bottom `calc(92px + …)` |
| `glass.css:436` | `.reminder-banner` top `calc(10px + …)` |

**`dvh` 使用**：`body{min-height:100dvh}` `theme.css:97`、`.app-shell{min-height:100dvh}` `layout.css:6`、`.app-loading{min-height:100dvh}` `layout.css:12`、`.sheet{max-height:88dvh}` `glass.css:325`。**无一处 `100vh`**。
**响应式断点只有两个**：`@media (min-width:520px)` 出现 3 次（`layout.css:695-711`、`:1173-1181`、`:1901-1906`），只改 grid 列数与 header padding；`@media (prefers-reduced-motion: reduce)` 1 次（`layout.css:713-718`，全局把动画/过渡压到 `0.01ms`）。

---

## 6. 计时 / 跑步大数字与 tabular-nums

**TSX 内联 `fontVariantNumeric` 出现 0 次**；`tabular-nums` 全部来自 CSS，`layout.css` 中共 **10 处**，位置如下：

| CSS 行 | 选择器 | 对应界面 |
|---|---|---|
| `layout.css:295` | `.timer-time` | 专注倒计时 52px（`TimerPage.tsx:242`） |
| `:740` | `.run-hero-head h1` | 本周跑量 32px（`RunPage.tsx:60-63`） |
| `:891` | `.run-list-pace` | 列表配速（`RunPage.tsx:139`、`RunHistoryPage.tsx:75`、`IeltsHomePage.tsx:159`、`ExamListPage.tsx:120`） |
| `:924` | `.stage-preview em` | 课程阶段时长（`RunLivePage.tsx:121`） |
| `:979` | `.stage-remain` | 阶段剩余 18px（`RunLivePage.tsx:186`） |
| `:1021` | `.run-metric strong` | 距离/时长/配速 24px（`RunLivePage.tsx:203/208/213/218`，`RunDetailPage.tsx:87/92/97/102/107/112`） |
| `:1136` | `.split-row strong` | 分段配速（`SplitList.tsx:41`） |
| `:1215` | `.english-stats strong` | 英语首页统计 20px（`EnglishHomePage.tsx:32/36/40`） |
| `:1565` | `.exam-summary strong` | 交卷汇总（`ExamTakePage.tsx:299-310`、`IeltsObjectiveRunner.tsx:151-162`、`IeltsWritingPage.tsx:206-217`、`IeltsSpeakingPage.tsx:290-301`） |
| `:1799` | `.score-main strong` | 成绩主分 30px（`AttemptResultPage.tsx:110`、`IeltsAttemptPage.tsx:93/100/107`） |

**有跳动风险、确认没有 tabular-nums 的数字**（逐条核对）：
- `ExamTakePage.tsx:161-163` / `IeltsObjectiveRunner.tsx:101-103` `剩余 {formatClock(timer.remaining)}` —— 容器是 `.exam-bar-info span`（`layout.css:1532-1534`，只有 `font-size:12px`，**无 tabular-nums**），考试倒计时每秒跳宽。
- `StatsPage.tsx:78/82/86/90` 四个统计值 `.stat-card strong{font-size:17px}`（`layout.css:482-484`，**无 tabular-nums**）。
- `IeltsWritingPage.tsx:91` `已用 {formatClock(timer.elapsed)}`、`IeltsSpeakingPage.tsx:186/189` `（{formatClock(...)}）`、`:232` `录音中 {formatClock(recordSeconds)}`、`IeltsSpeakingPage.tsx:232` 所在 `.section-head` 无 tabular-nums。
- `HabitsPage.tsx:309` `{form.durationMinutes} 分钟` 在 `.stepper strong{min-width:64px}`（`glass.css:304-307`，靠固定宽度规避跳动，但无 tabular-nums）。
- `RunLivePage.tsx:241` `本公里 {Math.round(tracker.splitProgress*100)}%`。
- `IeltsWritingPage.tsx:147-149` 字数统计。
- 另外 `RunLivePage.tsx:189` 的阶段进度条是 `<i style={{width}}>`，靠百分比非数字。

---

## 7. 当前 CSS 类命名体系总结

**没有任何命名规范（无 BEM、无前缀约束）**：全局层有 `.btn/.card 风格` 的短名（`glass.css`），页面层直接把页面语义塞进类名（`layout.css` 里 190 个独立类中的绝大多数），并有跨页复用造成的语义漂移。

### 7.1 全局复用类（`glass.css`，35 个独立类——真正的组件层）

| 组 | 类 | 行 |
|---|---|---|
| 卡片（唯一"卡片"类，**没有 `.card`**） | `.glass-card` | `glass.css:5-12` |
| 按钮 | `.btn` `.btn-primary` `.btn-secondary` `.btn-ghost` `.btn-danger` `.btn-block` `.btn-small` `.btn-large` `.btn-icon` | `:15-78` |
| 圆形图标按钮 | `.icon-button` `.icon-button.danger` | `:80-98` |
| Chip / 分段 | `.chip` `.chip.active` `.segmented` `.segmented button(.active)` | `:101-149` |
| 表单 | `.field` `.field > span` `.input` `.select` `.switch`（+ `.switch span/::after`） | `:152-235` |
| 进度环 | `.progress-ring` `.progress-ring-track` `.progress-ring-value` `.progress-ring-content` | `:238-265` |
| 打卡圈 | `.check-circle` `.check-circle.checked` | `:268-285` |
| 步进器 | `.stepper` `.stepper button` `.stepper strong` | `:288-307` |
| 底部弹层 | `.sheet-overlay` `.sheet` `.sheet-handle` `.sheet-header` `@keyframes sheet-up` | `:310-363` |
| 底部导航 | `.bottom-nav` `.nav-item` `.nav-item.active` | `:366-401` |
| Toast / 横幅 | `.toast` `@keyframes toast-in` `.reminder-banner` `@keyframes banner-in` | `:404-483` |
| 杂项状态 | `.spin`（`@keyframes spin`）、`.error-text`、`.success-text`、`.muted` | `:486-509` |

**注意 `.spin` 定义了但全仓 TSX 从未使用**（grep 0 命中）——即"加载中"从未用旋转图标，一律用文字。

### 7.2 设计令牌（`theme.css`，4 个独立类）

- 唯一的选择器类：`.sprout-pot` `.sprout-stem` `.sprout-leaf` `.sprout-bloom`（`theme.css:161-179`），供 `Sprout.tsx` 用。
- 其余全是 `:root` / `[data-theme='dark']` 变量（`theme.css:9-79`）：`--bg --bg-deep --surface --surface-solid --surface-strong --text --text-2 --text-3 --border --border-strong --accent --accent-strong --accent-soft --on-accent --warm --warm-soft --info --info-soft --danger --danger-soft --shadow --shadow-soft --glass-blur --radius(8px) --radius-sm(6px) --font`。
- 基础元素样式在 `theme.css`：`*{box-sizing}`、`html{-webkit-text-size-adjust:100%}`、`body`、`button`（reset：`border:none;background:none;padding:0`）、`button:disabled{opacity:.55}`（`:117-120`）、`a`、`h1/h2/h3`、`::selection`、**`:focus-visible{outline:2px solid var(--accent);outline-offset:2px}`**（`:146-149`，全仓唯一的焦点样式）。

### 7.3 页面/功能私有类（`layout.css`，190 个独立类）

按功能前缀分块（文件内也按此顺序组织）：

| 前缀/块 | 类（节选，行号见括号） |
|---|---|
| 骨架 | `.app-shell`(5) `.app-loading`(11) `.app-header`(21) `.brand`(32) `.app-main`(41) |
| 通用布局 | `.page`(45) `.section`(51) `.section-head`(57) `.section-link`(67) `.eyebrow`(75) `.empty-state`(150) |
| Today 私有 | `.today-hero` `.today-heading` `.today-count` `.growth-row` `.growth-text` `.growth-sub` `.focus-quick` `.habit-list` `.habit-row(.done)` `.habit-icon` `.habit-main` `.habit-name` `.habit-meta` `.habit-reminder` `.streak-chip`(82-234) |
| Timer 私有 | `.timer-page` `.timer-presets` `.custom-preset` `.custom-minutes` `.timer-main` `.phase-tabs` `.timer-time` `.timer-phase-label` `.round-dots` `.timer-controls` `.timer-bind`(237-337) |
| Habits 私有 | `.habit-manage-list` `.streak-list` `.habit-manage-row` `.habit-manage-main` `.template-grid` `.template-card` `.template-icon` `.template-name` `.template-desc` `.habit-form` `.icon-picker` `.weekday-picker` `.reminder-row` `.form-actions`(340-461) |
| Stats 私有 | `.stats-cards` `.stat-card` `.month-nav` `.heatmap*` `.ring-grid` `.ring-card` `.ring-emoji` `.ring-name` `.ring-value` `.chart-card` `.bar-chart` `.bar-col` `.bar-track` `.bar-fill` `.bar-label` `.streak-row`(464-645) |
| Settings 私有 | `.profile-card` `.profile-avatar` `.profile-meta` `.settings-card` `.settings-segmented` `.settings-line`(648-692) |
| Run 私有 | `.run-hero` `.run-hero-head` `.run-hero-meta` `.run-chart` `.run-hero-hint` `.plan-grid` `.plan-card` `.run-list` `.run-list-row` `.run-list-link` `.run-list-icon` `.run-list-pace` `.run-start-card` `.stage-preview` `.stage-tag(.warmup/.steady/.hard/.rest)` `.stage-banner` `.stage-head` `.stage-remain` `.stage-progress` `.run-metrics` `.sheet-metrics` `.run-metric` `.run-map-card` `.route-map*` `.route-legend` `.gps-line` `.split-card` `.split-current` `.split-list` `.split-row` `.split-name` `.split-bar` `.run-controls` `.sheet-actions` `.run-detail-head` `.run-back`(724-1171) |
| Run 错误/草稿 | `.confirm-message` `.draft-box` `.error-card`(837-869) |
| English 私有 | `.english-hero` `.english-stats` `.english-grid` `.english-card` `.english-list` `.english-row`(1187-1273) |
| Dict 私有 | `.dict-search-card` `.dict-search` `.dict-suggest` `.dict-meta` `.dict-entry` `.dict-entry-head` `.dict-entry-actions` `.dict-phonetic` `.dict-pos` `.dict-source(.api)` `.dict-meaning-cn` `.dict-meaning-en` `.dict-example` `.dict-tags` `.dict-history` `.dict-book` `.dict-book-row` `.dict-book-head` `.dict-book-actions` `.dict-book-meaning` `.dict-mastery` `.dict-import*`(1276-1461) |
| 模考私有（含雅思共用） | `.exam-grid` `.exam-card` `.exam-tag` `.exam-meta` `.exam-page` `.exam-bar` `.exam-bar-info` `.exam-actions` `.exam-summary` `.quiz-list` `.quiz-item(.review.ok/.bad/.skipped)` `.quiz-stem` `.quiz-index` `.quiz-type` `.quiz-options` `.quiz-option(.chosen/.right/.wrong)` `.quiz-option-key` `.quiz-tag` `.quiz-explanation` `.cloze-passage` `.cloze-blank`(1464-1708) |
| 阅读/写作/口语私有（雅思页与模考页共用） | `.reading-block` `.reading-passage` `.essay-card` `.essay-label` `.essay-prompt` `.essay-input` `.essay-body(.reference)` `.essay-list` `.score-card` `.score-main` `.table-wrap` `.data-table` `.checklist` `.checklist-row` `.speaking-card` `.question-list` `.speaking-timers` `.speaking-recorder` `.speaking-playback`(1710-1899) |

**跨页复用引起的命名漂移（事实）**：
- `.run-detail-head` 被 **雅思首页、模考列表、成绩页、雅思成绩页** 借用（`IeltsHomePage.tsx:64`、`ExamListPage.tsx:65`、`AttemptResultPage.tsx:97`、`IeltsAttemptPage.tsx:78`）。
- `.run-back` 被所有层级（含英语/雅思）借用（14 处，见 §1）。
- `.run-list` / `.run-list-row` / `.run-list-icon` / `.run-list-pace` / `.grow` 被 **模考历史成绩、雅思练习记录** 复用（`ExamListPage.tsx:106-129`、`IeltsHomePage.tsx:146-174`）。
- `.run-metric` 被跑步与交卷弹层复用（`RunLivePage.tsx:282-309`、`RunDetailPage.tsx:84-115`）。
- `.stage-progress` 被跑步阶段条与分段进度条复用（`RunLivePage.tsx:188`、`:244`），`layout.css:982-994` 配 `.split-current` 调间距（`:1095-1097`）。
- `.exam-bar` / `.exam-actions` / `.exam-summary` 被模考与雅思写作/口语共用。
- `.essay-card` / `.essay-label` / `.essay-body` / `.checklist` 同时服务英语模考与雅思写作/口语。
- `.score-main` 与 `.score-card` 被模考成绩页与雅思成绩页共用；`.score-card` 内实际还用了 **`.score-actions`（`AttemptResultPage.tsx:115`）—— 该 class 在任何 CSS 中都不存在**。

### 7.4 被 TSX 使用但 CSS 里不存在的类（`layout.css`/`glass.css`/`theme.css` 全查无）

| 类 | 使用处 | 说明 |
|---|---|---|
| `.stepper-field` | `HabitsPage.tsx:249`、`:294` | 无样式，等价于只有 `.field` |
| `.reminder-field` | `HabitsPage.tsx:325` | 无样式 |
| `.run-live` | `RunLivePage.tsx:178` | 无样式 |
| `.score-actions` | `AttemptResultPage.tsx:115` | 无样式（`.score-card` 只有 `justify-content:space-between`，`layout.css:1786`） |
| `.sheet-body` | `BottomSheet.tsx:23` | 无样式 |
| `.sprout` | `Sprout.tsx:9` | 无样式（只有 `.sprout-*` 子元素类） |
| `.grow` | `RunPage.tsx:132`、`RunLivePage.tsx:120`、`RunHistoryPage.tsx:68`、`ExamListPage.tsx:113`、`IeltsHomePage.tsx:153` | 只在 `.run-list-row .grow, .stage-preview .grow`（`layout.css:817-824`）下定义；在 `RunLivePage.tsx:120`（父级 `.stage-preview li`）可用，在 `.run-start-card` 之外的上下文不保证 |
| `.heatmap-cell.empty` | `Heatmap.tsx:24` | `.empty` 无定义（`aspect-ratio:1` 使其占位，无背景差异） |
| `.heatmap-cell.level-0` | `Heatmap.tsx:42` | `level-0` 无定义，回落 `.heatmap-cell` 默认背景（`layout.css:519-523`） |
| `.exam-bar-info span` 的 `error-text` 变体 | `ExamTakePage.tsx:161`、`IeltsObjectiveRunner.tsx:101` | 用 `className={timer.remaining === 0 ? 'error-text' : 'muted'}`，样式存在但**不带 tabular-nums** |

### 7.5 类命名风格观察（纯事实）

- 命名语言**全英文短横线**，唯一中文出现在文案而非类名。
- 状态一律用**附加类**而非 `data-*`：`.done`（`TodayPage.tsx:97`、`layout.css:180-182`）、`.checked`（`layout.css:281-285`）、`.active`（`.chip.active`/`.segmented button.active`/`.nav-item.active`/`.phase-tabs button.active`/`.icon-picker button.active`/`.weekday-picker button.active`）、`.filled`（`.round-dots span.filled`）、`.chosen/.right/.wrong/.ok/.bad/.skipped`（`layout.css:1581-1658`）。
- **模板字符串拼状态**是主要手法：`` `habit-row glass-card${done ? ' done' : ''}` ``（`TodayPage.tsx:97`）、`` `quiz-item glass-card review ${isCorrect ? 'ok' : yours === null ? 'skipped' : 'bad'}` ``（`QuestionReview.tsx:38`）、`` `stage-tag ${stage.intensity}` ``（`RunLivePage.tsx:117`）、`` `heatmap-cell level-${level}` ``（`Heatmap.tsx:32`）、`` `dict-source ${result.source}` ``（`DictPage.tsx:225`）。
- 颜色绕过令牌的硬编码共 7 处：`layout.css:944`（`rgba(76,155,214,.16)`/`#3d81b5`）、`:954`（`rgba(217,133,58,.16)`）、`:1349`（同 `#3d81b5`）、`:849-850`（`#e05252`/`rgba(224,82,82,.07)`）、`:1582`（`rgba(47,158,111,.4)`）、`:1586`（`rgba(207,90,90,.4)`）、`:1651/1656`（`rgba(47,158,111,.55)`/`rgba(207,90,90,.55)`），以及 `RunDetailPage.tsx:129/133/137` 的三个十六进制与 `RouteMap.tsx:111/117/118` 的 `#4c9bd6`/`#2f9e6f`/`#d9853a`。这些颜色**不随暗色主题变化**。

---

## 8. 逐页/逐组件事实明细

> 每项列：外层结构 → 类名序列；返回方式；状态；按钮进行中；无障碍；尺寸/数字要点。

### 页面

**TodayPage.tsx**（`/`，一级）
- 结构：`<div className="page">` → `<section className="today-hero glass-card">`（`.today-heading`+`h1`、`.today-count`）、`<div className="growth-row">`（`Sprout stage={stage}` 默认 72、`.growth-text`/`.growth-sub`、`<Link to="/timer" className="focus-quick">`）、`<section className="section">`（`.section-head` + `<Link to="/habits" className="section-link">管理`）、`.habit-list` 或 `.empty-state glass-card`。行 44-129。**无 sticky header、无内联样式**。
- 路由：仅 2 个 `<Link>`（`/timer` `:68`、`/habits` `:78` 与 `:87`），无 navigate。
- 状态：空态 `:83-88`；**无 loading、无 error 态**（错误只 toast `:39`）。无骨架屏。
- 按钮：整行 `<button className="habit-row glass-card…">`（`:95-122`）——**打卡无进行中态、无 disabled、无 aria-label**。
- 无障碍：1 个 button，0 aria-label；图标 `Bell/Check/Flame/Plus/Timer` 来自 lucide（`:3`），习惯图标是 emoji（`:100`）。`<h1>{greeting()}</h1>`（`:49`）是本页唯一 h1。
- 尺寸/数字：`.today-count strong{font-size:26px}`（`layout.css:104-107`）**无 tabular-nums**——`{doneCount}` / `{habits.length}` 变化时会跳宽。`.habit-icon{font-size:24px}` emoji 放大。

**TimerPage.tsx**（`/timer`，一级入口）
- 结构：`<div className="page timer-page">` → `<section className="timer-presets">`（`.chip`×2 + `.custom-preset`）、`<section className="timer-main glass-card">`（`.phase-tabs`、`ProgressRing size={230} stroke={10}`、`.timer-controls`）、`<section className="timer-bind glass-card">`（`<label className="field">`+`.input.select`）。行 203-305。**无 sticky header**；无 `style={{}}`。
- 路由：**无 Link、无 navigate**（纯本地状态页）。
- 状态：**无 loading / 空 / error 态**；`localStorage` 读取失败静默回落默认（`:41-44` 注释 `// 忽略损坏的本地状态`）；保存专注失败只 toast `专注记录保存失败，请检查网络`（`:100`）。无骨架屏。
- 按钮：`分钟`（`:225`，无 pending）、`开始`（`:252`，`disabled={displaySeconds <= 0}`）、`暂停`（`:257`）、`重置`（`:262`，aria-label="重置"）。**无任何"进行中"文案**。
- 无障碍：6 个 button，2 个 aria-label（`:223` 是 input 的、`:262` 是重置）。`.phase-tabs` 三个按钮（`:232-238`）用 `className={active}` 表达选中，**无 `aria-pressed`/`role="tab"`**。图标 `Pause/Play/RotateCcw` lucide（`:2`）。**无 h1**（页内无标题元素）。
- 尺寸/数字：`ProgressRing size={230}` 写死（`:241`，`ProgressRing.tsx:22` 转成 inline `width/height:230`）；`.custom-minutes{width:64px;height:34px}`（`layout.css:254-259`）；`.timer-time` 52px 且 `font-variant-numeric: tabular-nums`（`layout.css:292-297`）——**全仓唯一明确为倒计时加 tabular-nums 的地方**。

**RunPage.tsx**（`/run`）
- 结构：`<div className="page">` → `<section className="run-hero glass-card">`（`.run-hero-head`+`h1`+`.run-hero-meta`、`<div className="glass-card chart-card run-chart">`+`BarChart`、`<Link className="btn btn-primary btn-block btn-large">`、`.muted.run-hero-hint`）、`<section className="section">`（`.plan-grid`+`.plan-card.glass-card`×n）、`<section className="section">`（`.section-head`+`Link.section-link`、`.run-list` 或 `.empty-state glass-card`）。行 54-146。
- 路由：`Link to="/run/live?plan=free"`（`:81`）、`Link to={\`/run/live?plan=${plan.id}\`}`（`:96`）、`Link to="/run/history"`（`:113`）、`Link to={\`/run/${run.id}\`}`（`:128`）。无 navigate。
- 状态：loading `加载中…`（`:120`）；空态（`:122-124`）；错误 toast `跑步数据加载失败`（`:34`）。无骨架屏。
- 按钮：**0 个 `<button>`**，全部是 `Link` 扮成 `.btn`。
- 无障碍：0 button；图标 `Activity/ChevronRight/Flame/Play/Timer` lucide（`:3`）；`<h1>`（`:60`）。
- 尺寸/数字：`.run-hero-head h1{font-size:32px; font-variant-numeric:tabular-nums}`（`layout.css:738-741`）；`.run-list-pace` 带 tabular-nums（`:888-893`）；`BarChart` 内联高度百分比（`BarChart.tsx:14`）；`.bar-chart{height:150px}`、`.bar-track{max-width:34px}`（`layout.css:596/612`）。

**RunLivePage.tsx**（`/run/live?plan=`）
- **一个文件两条互斥返回分支**：
  - 未开始（`:105-175`）：`<div className="page">` → `<section className="glass-card run-start-card">`（`.eyebrow`、`h1`、`.muted`、`.stage-preview`+`.stage-tag`、`.error-text`、`.draft-box`、`.btn.btn-primary.btn-block.btn-large`、`<Link className="btn btn-ghost btn-block">`）。
  - 进行中（`:177-354`）：`<div className="page run-live">` → `.stage-banner.glass-card`（`.stage-head`、`.stage-remain`、`.stage-progress>i`）、`.run-metrics`（`.run-metric.glass-card`×4）、`.glass-card.run-map-card`（`RouteMap height={200}`、`.gps-line`）、`.section`（`.split-card`+`.split-current`+`SplitList compact`）、`.run-controls`、`BottomSheet`。
- 内联样式 2 处：`:189`、`:245` 的 `width: %`（进度条）。
- 路由：`useSearchParams` 取 `plan`（`:24-25`）；`navigate(\`/run/${id}\`,{replace:true})`（`:83`）、`navigate('/run')`（`:343`）、`<Link to="/run">`（`:169`）。跑步中挂 `beforeunload`（`:45-53`）。
- 状态：loading **无**；空态：无轨迹时由 `RouteMap` 显示 `等待定位…`（`:85`）；错误：`.error-text` 两种（浏览器不支持定位 `:128`；`上次保存失败：{saveError}` `:330-334`）；草稿卡（`:131-160`）。无骨架屏。
- 按钮：9 个 —— `重试保存/保存中…`（`:142-148`，disabled）、`丢弃这条`（`:149-158`）、`开始跑步`（`:162-168`）、`暂停`（`:260`）、`继续`（`:266`）、`结束`（`:271`）、`放弃本次`（`:338-347`）、`保存记录/保存中…`（`:348-350`，disabled）。**0 个 aria-label**。
- 无障碍：0/9；图标 `Check/Pause/Play/Square` lucide（`:3`）；`<h1>{tracker.plan.name}</h1>`（`:110`）只出现在未开始分支——**跑步进行中页面无 h1**。
- 尺寸/数字：`RouteMap height={200}` 写死（`:224`）；`.run-metric strong{font-size:24px;tabular-nums}`（`layout.css:1018-1022`）；`.stage-remain{font-size:18px;tabular-nums}`（`:976-980`）；`.stage-preview{max-height:260px;overflow-y:auto}`（`:906-913`）。

**RunHistoryPage.tsx**（`/run/history`）
- 结构：`<div className="page">` → `<section className="glass-card run-detail-head">`（`<Link className="run-back">`、`h1`、`.muted`）→ `加载中…` / `.empty-state glass-card` / `.run-list`。行 38-81。无内联样式。
- 路由：`Link to="/run"`（`:41`）、`/run/live?plan=free`（`:57`）、`/run/${id}`（`:64`）。
- 状态：loading `:53`、空态 `:55-60`、错误 toast `记录加载失败`（`:28`）。无骨架屏。
- 按钮：**0 个 `<button>`**。
- 无障碍：图标 `ArrowLeft/Flame` lucide（`:3`）；`<h1>全部记录</h1>`（`:45`）。
- 数字：`.run-list-pace` tabular-nums（经 `:75`）。

**RunDetailPage.tsx**（`/run/:id`）
- 结构：bare `加载中…`（`:54`，**不在 `.page` 内**）→ 缺数据时 `.page`+`.empty-state glass-card`（`:57-65`）→ 正常时 `.page`：`.glass-card.run-detail-head`（`.run-back`、`h1`、`.muted`）、`.run-metrics`（`.run-metric.glass-card`×6）、`.section`（`.run-map-card`+`RouteMap height={220}`+`.route-legend`）、`.section`（`.split-card`+`SplitList`）、`.btn.btn-danger.btn-block`、`ConfirmDialog`。行 70-167。
- 路由：`useParams()`（`:15`）、`Link to="/run"`（`:41`、`:73`）、`navigate('/run',{replace:true})`（`:47`）。
- 状态：loading `加载中…`（`:54`）、空态 `找不到这条记录`（`:59`）、错误 toast `记录不存在或已被删除`（`:31`）。无骨架屏。
- 按钮：`{deleting ? '删除中…' : '删除这次记录'}` + `disabled={deleting}`（`:154-157`）；删除失败后**不重置 `deleting`**（`:50` 在 catch 里 `setDeleting(false)`，实际有重置）。0 aria-label。
- 无障碍：1 button / 0 aria-label；图标 `ArrowLeft/Trash2` lucide；`<h1>`（`:77`）。
- 尺寸/数字：`RouteMap height={220}`（`:125`）；图例三色**硬编码**（`:129/133/137`）；`.run-metric strong` tabular-nums。

**EnglishHomePage.tsx**（`/english`）
- 结构：`.page` → `.english-hero.glass-card`（`.eyebrow`、`h1`、`.english-stats`(3×div>strong+span)、`.muted`）→ `.section`>`.english-grid`>4 个 `<Link className="english-card glass-card">` → `.section`>`.glass-card.english-list`>`.english-row`×4 或 `<p className="muted">加载中…</p>`。行 25-113。
- 路由：`/english/dict`、`/english/exam`、`/english/ielts`、`/timer`（`:52-71`）。无 navigate。
- 状态：loading 塞在 `.english-list` 里（`:109`）；**无空态、无错误态**（`.catch(() => undefined)` `:19`）。无骨架屏。
- 按钮：0。
- 无障碍：图标 `GraduationCap/Library/PenLine/Sparkles` lucide（`:3`）；`<h1>词典 · 模考 · 雅思</h1>`（`:29`）。
- 数字：`.english-stats strong{font-size:20px;tabular-nums}`（`layout.css:1213-1216`）——但 `wordCount ?? '—'`（`:32`）会显示破折号。

**DictPage.tsx**（`/english/dict`）
- 结构：`.page` → `.glass-card.dict-search-card`（`.run-back`、`.dict-search`(input+button)、`.dict-suggest`、`.muted.dict-meta`）→ `{result &&}` `.glass-card.dict-entry`（`.dict-entry-head`/`.dict-entry-actions`、`.dict-source`、`.dict-meaning-cn`、`.dict-meaning-en`、`.dict-example`、`.dict-tags`）→ `{history.length>0}` `.section`>`.dict-history` → `.section`>`.dict-book`(`.dict-book-row.glass-card`+`.dict-mastery`) 或 `.muted` → `.section`>`.dict-import`（`.segmented`、`textarea.input.dict-import-text`、`.dict-import-actions`）。行 161-385。
- 路由：`Link to="/english"`（`:164`）。无 navigate。输入框 `onKeyDown` Enter 查询（`:174-176`）。
- 状态：loading **无**（`result` 为空就不渲染结果区）；空态 `:282`、`没查到` `:252-255`；错误一律 toast（`:58/76/106/116/126/146`）。无骨架屏。
- 按钮：14 个 —— `查询/查询中`（`:178-181`，disabled）、建议 chip（`:186`）、`朗读`（`:212`）、`加入生词本`（`:218`）、`最近查询` chip（`:268`）、`朗读`（`:293`）、`移除`（`:299`）、掌握度 4 个 chip（`:308`）、`收起/展开`（`:326`，用 `.section-link` 类名套在 button 上）、`选择文件`（`:369`）、`开始导入/导入中…`（`:373-375`，disabled）、`清空`（`:377`）。5 个 aria-label。
- 无障碍：5/14；`<input ref={fileRef} type="file" hidden>`（`:359-368`）无 aria-label；图标 `ArrowLeft/BookmarkPlus/Search/Trash2/Upload/Volume2/X` lucide；`<h1>{entry.term}</h1>`（`:207`）。
- 尺寸/数字：`.dict-import-text{height:160px;font-family:ui-monospace,...}`（`layout.css:1448-1455`）；`.dict-import code` 内联代码块样式（`:1441-1446`）。

**ExamListPage.tsx**（`/english/exam`）
- 结构：`.page` → `.glass-card.run-detail-head`（`.run-back`、h1、`.muted`）→ `.section`>`.exam-grid`>`.exam-card.glass-card`×n（`加载中…` 或列表）→ `.section`>`.run-list`(`.run-list-row.glass-card`+`.run-list-link`+`icon-button.danger`) 或 `.muted` → `ConfirmDialog`。行 63-143。
- 路由：`Link to="/english"`（`:66`）、`/english/exam/${paper.id}`（`:83`）、`/english/attempt/${id}`（`:109`）。无 navigate。
- 状态：loading `:79`；空态 `:104`；错误 toast `模考数据加载失败`（`:53`）+ `已删除这份成绩`（`:32`）。无骨架屏。
- 按钮：1 个（`:122-128`，`aria-label="删除这份成绩"`，无 busy）；ConfirmDialog 内 2 个（busy 时 `处理中…`）。
- 无障碍：1/1；图标 `ArrowLeft/ClipboardList/Clock/Trash2` lucide；`<h1>英语模考</h1>`（`:70`）。

**ExamTakePage.tsx**（`/english/exam/:paperId`）
- 结构：bare `加载中…`（`:136`）→ `.page`+`.empty-state`（`:139-147`）→ `.page.exam-page`：`.exam-bar.glass-card`（`.run-back`、`.exam-bar-info`）、`.error-text`（超时提示 `:168`）、`paper.sections.map` 产出 `.section`×n（含 `.cloze-passage`/`.cloze-blank`、`<details className="glass-card reading-passage" open>`、`.glass-card.essay-card`+`.input.essay-input`）、`.exam-actions`>`.btn…`、`BottomSheet`（`.exam-summary`、`.field`、`.sheet-actions`）。行 152-341。
- 路由：`useParams`（`:35`）、`Link to="/english/exam"`（`:155`）、`navigate(\`/english/attempt/${id}\`,{replace:true})`（`:129`）。
- 状态：loading `:136`；空态 `找不到这套试卷`（`:141`）；错误 toast `试卷不存在`（`:74`）、`交卷失败，请稍后再试`（`:131`）。答案与草稿用 `useStoredState` 存 localStorage（`:48-55`）。无骨架屏。
- 按钮：3 个 —— `交卷`（`:289-292`）、`继续答题`（`:328`）、`确认交卷/交卷中…`（`:331-337`，disabled）。0 aria-label。
- 无障碍：`<section className="exam-bar glass-card">` 是 **sticky**（`.exam-bar{position:sticky; top:calc(48px + env(safe-area-inset-top)); z-index:30}` `layout.css:1511-1519`），`.exam-actions{position:sticky; bottom:calc(84px + env(safe-area-inset-bottom)); z-index:25}`（`:1536-1540`）。**无 h1**（只有 `.exam-bar-info strong` 与各 section 的 h2）。图标 `ArrowLeft/ClipboardCheck` lucide。
- 数字：`剩余 {formatClock(timer.remaining)}` 在 `.exam-bar-info span`，**无 tabular-nums**（会跳动）；`.exam-summary strong{font-size:18px;tabular-nums}`（有）；`.essay-input{height:220px}`；`.quiz-index`/`.quiz-option-key` 22px 圆形。

**AttemptResultPage.tsx**（`/english/attempt/:id`）
- 结构：bare `加载中…`（`:79`）→ `.page`+`.empty-state`（`:82-90`）→ `.page`：`.glass-card.run-detail-head`、`.score-card.glass-card`（`.score-main`+`.score-actions`）、`{questions.length>0 && <QuestionReview/>}`、`{review?.translation &&}` `.section`+`.glass-card.essay-card`（`.essay-label`/`.essay-body`/`.essay-body.reference`/`.essay-list`）、`{review?.writing &&}` 同构、`.btn.btn-danger.btn-block`、`<Link className="btn btn-ghost btn-block">`、`ConfirmDialog`。行 95-189。
- 路由：`useParams`（`:34`）、`Link to="/english/exam"`（`:98`、`:176`）、`/english/exam/${attempt.paperId}`（`:116`）、`navigate('/english/exam',{replace:true})`（`:49`）。
- 状态：loading `:79`；空态 `找不到这份成绩`（`:84`）；错误 toast `成绩记录不存在`（`:69`）、`删除失败`（`:51`）、`已删除`（`:48`）。`splitWriting` 把合并字段拆开，未作答显示 `（未作答）`（`:135`、`:158`）。无骨架屏。
- 按钮：1 个（`:171-174`，`删除这份成绩` / `删除中…` + disabled）。0 aria-label。
- 无障碍：`.score-actions`（`:115`）**CSS 中不存在**；图标 `ArrowLeft/RotateCcw/Trash2` lucide；`<h1>{attempt.paperTitle}</h1>`（`:102`）。
- 数字：`.score-main strong{font-size:30px;tabular-nums}`（`layout.css:1797-1800`）。

**IeltsHomePage.tsx**（`/english/ielts`）
- 结构：`.page` → `.glass-card.run-detail-head`（`.run-back`、h1、`.muted`）→ `加载中…` / `overview ? <>…</>`（`.section`>`.english-grid`>4 个 `.english-card.glass-card`、`.section`>`.glass-card.english-list`）→ `.section`>`.run-list`（`.run-list-row.glass-card`>`.run-list-link` + `icon-button.danger`）或 `.muted` → `ConfirmDialog`。行 62-193。
- 路由：`Link to="/english"`（`:65`）、四个技能页（`:81/89/97/102`）、`/english/ielts/attempt/${id}`（`:149`）。无 navigate。
- 状态：loading `:76`；`overview` 为假时整块渲染 `null`（`:137`）——**静默无内容**；空态 `还没有记录，做完阅读或听力就会出现在这里。`（`:144`）；错误 toast `雅思题库加载失败`（`:52`）、`删除失败，请稍后再试`（`:34`）、`已删除这条练习记录`（`:31`）。无骨架屏。
- 按钮：1 个（`:167-173`，`aria-label="删除这条练习记录"`）。
- 无障碍：1/1；图标 `ArrowLeft/BookOpen/Headphones/Mic/PenLine/Trash2` lucide；`<h1>雅思模考</h1>`（`:69`）。
- 数字：`.run-list-pace`（`:159`）带 tabular-nums；Band 文案 `Band {attempt.band}` / `{scorePercent}%` / `已记录`（`:160-164`）。

**IeltsReadingPage.tsx**（`/english/ielts/reading`）
- 结构：**44 行薄包装**，`if (!test) return <p className="muted">加载中…</p>;`（`:26`）后直接返回 `<IeltsObjectiveRunner storageKey="jiwei_ielts_reading" durationMinutes title note backTo="/english/ielts" submitPath="/ielts/reading/submit" sections={test.passages.map(...)} />`（`:28-43`）。
- 路由：无自身 Link/navigate，返回由 runner 的 `backTo` 决定。
- 状态：**加载中与加载失败共用同一文案**（`:26`），失败只 toast `阅读题库加载失败`（`:19`）后永久停在"加载中…"。无骨架屏。
- 按钮/无障碍/数字：本文件 0 button、0 内联样式；无障碍与数字全部继承 `IeltsObjectiveRunner`。

**IeltsListeningPage.tsx**（`/english/ielts/listening`）
- 与 Reading 完全同构：`:26` 同样的 `if (!test) return <p className="muted">加载中…</p>;`，`:28-42` 用 `storageKey="jiwei_ielts_listening"`、`submitPath="/ielts/listening/submit"`、`sections` 来自 `test.sections.map`（含 `transcript`）。失败 toast `听力题库加载失败`（`:19`）。

**IeltsWritingPage.tsx**（`/english/ielts/writing`）
- 结构：`if (!test || !task) return <p className="muted">加载中…</p>;`（`:79`）→ `.page`：`.exam-bar.glass-card`（`.run-back`、`.exam-bar-info`）、`.segmented`（Task 1/2 切换）、`.glass-card.essay-card`（`.essay-label`、`.essay-prompt`、可选 `.table-wrap`>`.data-table`、`textarea.input.essay-input`、字数 `<p className={words>=minWords?'success-text':'muted'}>`）、`.section`>`.glass-card.checklist`（`.checklist-row`+checkbox）、`.section`>`.section-link` 按钮切换范文 + `.glass-card.essay-card`、`.exam-actions`>button、`BottomSheet`。行 81-245。**内联样式 0**。
- 路由：`Link to="/english/ielts"`（`:84`）、`navigate(\`/english/ielts/attempt/${id}\`,{replace:true})`（`:72`）。
- 状态：loading 与"题库不存在"共用 `加载中…`（`:79`）；失败 toast `写作题库加载失败`（`:41`）、`记录失败，请稍后再试`（`:74`）、字数不足提示 `还差 N 词才达到建议字数，也可以先提交`（`:55`）。草稿/自查用 `useStoredState`（`:20-24`）。无骨架屏。
- 按钮：5 个 —— Task 切换（`:98`）、`对照查看/收起`（`:182-185`）、`记录本次练习`（`:196-199`）、`继续写`（`:236`）、`确认记录/记录中…`（`:239-241`，disabled）。**0 aria-label**。
- 无障碍：0/5；`.segmented` 无 `role="tablist"`；`.checklist-row` 用 `<label>` 包裹 checkbox（`:164-174`）**无 aria-label、无 htmlFor**；图标 `ArrowLeft/ClipboardCheck/Eye` lucide。**无 h1、无 h2 之外的层级**（`.section-head h2`）。
- 尺寸/数字：`timer.elapsed` 在 `.exam-bar-info span` → 无 tabular-nums；`.exam-summary strong` 有 tabular-nums；`.essay-input{height:220px}`；`.data-table` 单元格 `white-space:nowrap` + `.table-wrap{overflow-x:auto}`。

**IeltsSpeakingPage.tsx**（`/english/ielts/speaking`）
- 结构：`if (!test) return <p className="muted">加载中…</p>;`（`:120`）→ `.page`：`.exam-bar.glass-card`、`.segmented`（Part 1/2/3）、Part1 `.section`>`.glass-card.speaking-card`×n+`.question-list`、Part2 `.section`>`.speaking-card`（`.essay-label`、`.essay-prompt`、`.question-list`、`.speaking-timers`>2 个 `.btn.btn-ghost.btn-small`、`.segmented` 卡切换）、Part3 同 Part1、`.section`>`.glass-card.speaking-recorder`（录音按钮 / `.speaking-playback`>`<audio controls>` + `<a download>`）、`.section`>`.glass-card.checklist`、`.exam-actions`、`BottomSheet`。行 124-327。
- 路由：`Link to="/english/ielts"`（`:127`）、`navigate(\`/english/ielts/attempt/${id}\`,{replace:true})`（`:113`）。
- 状态：loading/缺失共用 `加载中…`（`:120`）；失败 toast `口语题库加载失败`（`:43`）、`当前浏览器不支持录音`（`:65`）、`无法录音：请检查麦克风权限（需要 https 或 localhost）`（`:88`）、`记录失败，请稍后再试`（`:115`）；页面内提示 `录音只存在浏览器里，不会上传`（`:133`）、`录音只保存在浏览器里…`（`IeltsAttemptPage.tsx:134`）。**无空态**。无骨架屏。
- 按钮：11 个 —— 3 个 Part 切换（`:138-146`）、`1 分钟准备（{formatClock}）`（`:185`）、`陈述 N 分钟（{formatClock}）`（`:188`）、卡切换×n（`:194`）、`停止录音`（`:236`）/`开始录音`（`:241`）、`继续练习`（`:319`）、`确认记录/记录中…`（`:322-324`，disabled）。**0 aria-label**。
- 无障碍：0/11；`<audio controls src={audioUrl}>`（`:248`）无 aria-label；下载用 `<a download="ielts-speaking.webm">`（`:249`）；图标 `ArrowLeft/ClipboardCheck/Download/Mic/Square` lucide；**无 h1**。
- 尺寸/数字：`formatClock` 出现在 4 处（`:186`、`:189`、`:232`、`:290`），**均无 tabular-nums 容器**（`.section-head`、`.exam-summary strong` 中只有后者有）；`.speaking-playback audio{width:100%}`（`layout.css:1897-1899`）。

**IeltsAttemptPage.tsx**（`/english/ielts/attempt/:id`）
- 结构：bare `加载中…`（`:62`）→ `.page`+`.empty-state`（`:64-74`）→ `.page`：`.glass-card.run-detail-head`、`.score-card.glass-card`（`.score-main` 三态：Band / 百分比 / `formatClock`）、`{questions.length>0 && <QuestionReview/>}`、`{kind==='ielts-writing' &&}` `.section`>`.essay-card`、`{kind==='ielts-speaking' &&}` `.section`>`.essay-card`、`.btn.btn-danger.btn-block`、`<Link className="btn btn-ghost btn-block">`、`ConfirmDialog`。行 76-157。
- 路由：`useParams`（`:21`）、`Link to="/english/ielts"`（`:79`、`:144`）、`navigate('/english/ielts',{replace:true})`（`:35`）。
- 状态：loading `:62`；空态 `找不到这条记录`（`:67`）；错误 toast `记录不存在`（`:52`）、`删除失败`（`:37`）。无骨架屏。
- 按钮：1 个（`:139-142`，`删除这条记录`/`删除中…` + disabled）。
- 无障碍：图标 `ArrowLeft/Trash2` lucide；`<h1>{KIND_LABELS[...] ?? '雅思练习'}</h1>`（`:83`）。
- 数字：`.score-main strong` tabular-nums（经 `layout.css:1799`）；`{attempt.writing || '（没有内容）'}`（`:123`）。

**HabitsPage.tsx**（`/habits`）
- 结构：`.page` → `.section`（`.section-head`+`新建` 按钮；`.habit-manage-list`>`.habit-manage-row.glass-card`×n，或 `<p className="muted">`）→ `.section`（`.section-head`+`h2>习惯模板`；`.template-grid`>`.template-card.glass-card`×n）→ `BottomSheet`（`<form className="habit-form">`：`.field`×n、`.icon-picker`、`.segmented`、`.stepper-field`>`.stepper`、`.weekday-picker`、`.reminder-field`>`.reminder-row`>`.switch`、`.form-actions`）→ `ConfirmDialog`。行 134-381。**无内联样式**。
- 路由：**无 Link、无 navigate**（全靠弹层就地编辑）。
- 状态：loading **无**（模板请求 `:47-49` 无 loading/无 catch → 失败静默空列表）；空态 `还没有习惯，新建一个或从模板添加。`（`:145`）；错误 toast `保存失败，请稍后再试`（`:91`）、`删除失败，请稍后再试`（`:111`）、`添加失败`（`:122`）。无骨架屏。
- 按钮：15 个 —— `新建`（`:139`）、`编辑`（`:161`，aria-label）、`删除`（`:164`，aria-label）、模板卡×n（`:179`）、图标选择器 12 个中的一个（`:209-217`，**无 aria-label，内容只有 emoji**）、频率 3 个（`:224-244`）、stepper 2+2 个（`:252-264`、`:297-321`，文案 `−`/`+` 与 `-`/`+` **不一致**：每周目标用 U+2212，时长用 ASCII 连字符）、星期 7 个（`:274-288`）、`删除`（`:348-359`）、`保存`（`:361-363`）。
- **进行中**：只有 `保存` 有 `disabled={saving || !form.name.trim()}`（`:361`），**文案始终是"保存"，没有"保存中"**；`删除`（`:348-359`）与弹层里的删除都靠 ConfirmDialog 的 `处理中…`。
- 无障碍：15 button / **2 aria-label**（`:161`、`:164`）；`.switch` 的 checkbox 无标签文字（`:335-342`）；图标 `Pencil/Plus/Trash2` lucide + `ICONS` emoji（`:12`）；**无 h1**（只有 h2）。
- 尺寸/数字：`.icon-picker{grid-template-columns:repeat(6,1fr)}` + `button{aspect-ratio:1;font-size:20px}`（`layout.css:404-424`）、`.weekday-picker button{38px×38px}`（`:431-439`）、`.custom-*` 无；`.stepper strong{min-width:64px}`（`glass.css:304-307`）；使用 `.stepper-field`/`.reminder-field` 但**两者无样式**（`:249`、`:294`、`:325`）。

**StatsPage.tsx**（`/stats`）
- 结构：`.page` → `.stats-cards`（`.stat-card.glass-card`×4：今日/本周/累计专注 + 累计打卡）→ `.section`（`.section-head`+`h2>月度热力图`+`.month-nav`(2 个 `icon-button`+`span`)、`.glass-card.heatmap-card`>Heatmap）→ `.section`（`.section-head`、`.ring-grid`>`.ring-card.glass-card`>ProgressRing+`.ring-emoji`/`.ring-name`/`.ring-value`）→ `.section`（`.glass-card.chart-card`>BarChart）→ `.section`（`.streak-list`>`.streak-row.glass-card`，或 `.muted`）。行 73-162。**无内联样式**。
- 路由：**无 Link、无 navigate**（月份切换为本地 `useState`，`:98-104`）。
- 状态：**无 loading 态**；空态只有连续记录一处（`:157`）；错误**完全静默**——专注失败 `setFocus(null)`（`:32`）、热力图失败 `setHeatmap([])`（`:47`），页面照常渲染 0 值。无骨架屏。
- 按钮：2 个，均 `aria-label="上一月"/"下一月"`（`:98`、`:102`）。
- 无障碍：2/2；图标 `ChevronLeft/ChevronRight` lucide（`:2`）；**无 h1**；热力图单元格是 `<span title="...">`（`Heatmap.tsx:30-34`）——`title` 是唯一的信息载体，**无 role、无可见文字**。
- 尺寸/数字：`.stat-card strong{font-size:17px}`（`layout.css:482-484`）**无 tabular-nums**；`.heatmap-cell{aspect-ratio:1}`（`:519-523`）、`.heatmap-scale .heatmap-cell{width:12px}`（`:551-554`）；`.ring-grid` 2 列 → 520px 上 3 列（`:556-560`、`:704-706`）；`.bar-chart{height:150px}`。

**SettingsPage.tsx**（`/settings`）
- 结构：`.page` → `.profile-card.glass-card`（`.profile-avatar`+User 图标、`h2`、`.profile-meta`）→ 3 个 `.section`（`.section-head`+h2；`.glass-card.settings-card` 内分别是 `.segmented.settings-segmented`+`.muted`、`<p>` 提醒说明、`<p className="settings-line">`+HardDrive）。行 12-78。
- 路由：**无 Link、无 navigate**（顶栏图标进入，靠浏览器/底栏离开）。
- 状态：**无 loading / 空 / error 态**；无骨架屏。
- 按钮：3 个（主题 `自动`/`浅色`/`深色`，`:30-49`），**0 aria-label**，选中态靠 `className={active}` 无 `aria-pressed`。
- 无障碍：0/3；图标 `HardDrive/Moon/Sun/User` lucide（`:1`）；**无 h1**（只有 h2）。
- 尺寸/数字：`.profile-avatar{52px×52px}`（`layout.css:655-665`）；`{reminderCount}`（`:61`）无 tabular-nums。

### 组件

**BottomNav.tsx**
- 结构：`<nav className="bottom-nav">` + 5 个 `NavLink`（`items` 数组 `:4-10`：`/`今日 Sun、`/run`跑步 Footprints、`/english`英语 Languages、`/habits`习惯 ListChecks、`/stats`统计 ChartColumn）。
- 路由：`NavLink` + `end={item.to === '/'}`（`:19`），激活态靠 `className={({isActive}) => \`nav-item${isActive ? ' active' : ''}\`}`（`:20`）。**无 `aria-current`**。
- 状态/按钮/尺寸：0 button；`glass.css:366-401`，`grid-template-columns:repeat(5,1fr)`、`max-width:456px`、`bottom:max(10px,env(safe-area-inset-bottom))`、`.nav-item{font-size:10.5px}`（`glass.css:392`）；图标 `size={21}` 写死（`:22`）。
- 无障碍：`<nav>` 无 `aria-label`；每个图标按钮有可见文字（`:23`）。

**BottomSheet.tsx**
- 结构：`if (!open) return null`（`:12`）→ `<div className="sheet-overlay" onClick={onClose}>` → `<div className="sheet" onClick={stopPropagation}>` → `.sheet-handle`、`.sheet-header`（`<h2>{title}</h2>` + `icon-button` 关闭）、`<div className="sheet-body">{children}</div>`。**28 行，无内联样式**。
- 无障碍：**只有关闭按钮有 `aria-label="关闭"`**（`:19`）；**无 `role="dialog"`、无 `aria-modal`、无 `aria-labelledby`、无 Escape 键处理、无 focus trap、无焦点回归**；遮罩点击关闭。
- 尺寸：`.sheet{max-width:520px;max-height:88dvh;padding:10px 18px calc(18px + env(safe-area-inset-bottom))}`（`glass.css:322-333`）；`.sheet-overlay{z-index:60}`（`:310-320`）；`.sheet-body` 无样式。

**ConfirmDialog.tsx**
- 结构：包一层 `BottomSheet`（`:32`）→ `<p className="confirm-message">{message}</p>` → `.sheet-actions`（取消 + 确认）。Props：`confirmText='确认删除'`、`cancelText='取消'`、`danger=true`、`busy=false`（`:24-28`）。
- 按钮：取消 `disabled={busy}`（`:35`）；确认 `{busy ? '处理中…' : confirmText}` + `disabled={busy}`（`:38-44`），危险色按 `danger` 切 `btn-danger`/`btn-primary`。
- 无障碍：0 aria-label（两个按钮都有可见文字）；无 `role="alertdialog"`。
- 文件头注释（`:15-19`）明确记录了**为什么不用 `window.confirm`**：嵌入式预览/受控 WebView 里原生 confirm 被静默拦截、直接返回 false。`HabitsPage.tsx:97` 有同样注释。

**ErrorBoundary.tsx**
- 类组件；`getDerivedStateFromError`（`:20-22`）+ `componentDidCatch` 打 `console.error('[积微] 页面渲染异常', error, info.componentStack)`（`:24-26`）。
- 兜底 UI：`.page`>`.glass-card.error-card`：`.eyebrow 出了点问题`、`<h1>{title ?? '这个页面没能正常显示'}</h1>`、`.muted` 说明、`<p className="error-text">{error.message || '未知错误'}</p>`、`.sheet-actions`>2 个按钮（`重试当前页` `:46`；`回到今日页` `:49-52` 用 `window.location.assign('/')`）。
- 无障碍：2 button / **0 aria-label**（均有文字）；无 `role="alert"`、无 `aria-live`。
- 尺寸：`.error-card{display:flex;flex-direction:column;gap:10px}`、`.error-card .sheet-actions{margin-top:8px}`（`layout.css:861-869`）。

**Heatmap.tsx**
- 结构：`.heatmap` → `.heatmap-weekdays`（`weekdayNames()` 逐个 span）→ `.heatmap-grid`（先用 `Array.from({length: firstDow})` 填 `.heatmap-cell.empty` `:23-25`，再按 `days` 渲染 `.heatmap-cell.level-${level}` `:26-36`）→ `.heatmap-legend`（`.heatmap-scale`：`少` + `level-0..3` + `多`）。
- 无状态、无按钮、无内联样式。
- 无障碍：**0 aria-label、0 role**；信息全在 `title` 属性（`:33` `${day.date}：打卡 ${day.checkins} 次，专注 ${day.focusMinutes} 分钟`）；空格子 `.empty` 无样式、无文字。
- 尺寸：`.heatmap-grid{grid-template-columns:repeat(7,1fr);gap:4px}`（`layout.css:513-517`）、`.heatmap-cell{aspect-ratio:1;border-radius:3px}`（`:519-523`）；`level-2` 用 `color-mix(in srgb, var(--accent) 55%, transparent)`（`:529-531`）。

**ProgressRing.tsx**
- Props：`size=84`、`stroke=7`、`progress`、`children`（`:3-8`）。计算 `radius/circumference/offset`，`clamped = Math.min(1, Math.max(0, progress))`（`:18`）。
- 结构：`<div className="progress-ring" style={{width:size, height:size}}>` + `<svg width={size} height={size} viewBox=…>`（两个 `<circle>`：`.progress-ring-track`/`.progress-ring-value`，后者 `strokeDasharray`/`strokeDashoffset`/`rotate(-90 …)`）+ `.progress-ring-content`。
- 无障碍：**无 `role="progressbar"`、无 `aria-valuenow`、无 aria-label**；`children` 里通常放 emoji 或数字（`TimerPage.tsx:241-248`、`StatsPage.tsx:122-124`）。
- 尺寸：**写死 px**——`TimerPage.tsx:241` 传 `size={230}`、`StatsPage.tsx:122` 传 `size={76}`，均落到 inline `width/height`，不随字体缩放。

**BarChart.tsx**
- Props：`data: {label, value, title?}[]`。`max = Math.max(1, ...values)`（`:6`）。
- 结构：`.bar-chart` → 每个数据点 `.bar-col`（带 `title={d.title ?? \`${d.label}: ${d.value} 分钟\`}` `:10`）→ `.bar-track` → `.bar-fill style={{height: \`${Math.max(4,(value/max)*100)}%\`}}`（`:12-15`）→ `.bar-label`。
- 无障碍：**0 role、0 aria-label**，唯一语义是 `title`；**最小值硬编码 4%**（`:14`，即便值为 0 也显示一根 4% 的柱子）。
- 尺寸：`.bar-chart{height:150px;gap:8px}`、`.bar-track{max-width:34px}`、`.bar-label{font-size:10px}`（`layout.css:592-633`）。

**RouteMap.tsx**
- Props：`points`、`height=200`、`colorByPace=true`、`referencePace=null`（`:5-10`）；常量 `VIEW_WIDTH=300`、`MAX_COLORED_SEGMENTS=1200`（`:12-13`）。
- 纯 SVG 投影（`:22-80`），无地图底图。空数据分支：`<div className="route-map route-map-empty" style={{height}}>` + `等待定位…` / `轨迹点还太少`（`:82-88`）。
- 有数据：`<svg viewBox={\`0 0 ${VIEW_WIDTH} ${height}\`} role="img" aria-label="跑步轨迹">`（`:92`）→ `.route-map-bg` `<rect rx="10">`（`:93`）→ 逐段 `<line>`（色由 `paceColor` 决定，`strokeWidth 2.4`）或 `<polyline>` → 起点 `<circle r=4.5 fill="#2f9e6f">`、终点 `<circle r=4.5 fill="#d9853a">`（`:117-118`）。
- 无障碍：**全仓唯一有 `role="img"` + `aria-label` 的图形组件**（`:92`）；但**无 `<title>` 子元素**，无坐标/距离文字说明。
- 尺寸：`height` 由调用方传 200/220；`VIEW_WIDTH=300` 写死；颜色 `#4c9bd6/#2f9e6f/#d9853a` 硬编码，不随主题。`.route-map{border-radius:10px;overflow:hidden}`、`svg{width:100%;height:auto}`（`layout.css:1036-1045`）。

**SplitList.tsx**
- Props：`splits`、`compact=false`、`emptyHint='跑满 1 公里后自动记一段'`（`:4-8`）。
- 空分支：`if (splits.length === 0) return <p className="muted">{emptyHint}</p>;`（`:16`）。
- 结构：`.split-list` → `.split-row`（`title={\`${formatPace(pace)} / 公里 · 用时 ${formatClock(...)}\`}` `:33`）→ `.split-name` + `.split-bar`>`.split-bar i style={{width, background: paceColor(...)}}` + `<strong>{formatPace(pace)}</strong>`。`compact` 时只取末尾 4 条（`:21` `splits.slice(-4)`）。
- 无障碍：**0 role、0 aria-label**，唯一语义是 `title`；条宽 `Math.max(12, (slowest/pace)*100)`（`:27`，最小 12%）。
- 尺寸：`.split-name{width:72px}`、`.split-row strong{min-width:58px;tabular-nums}`、`.split-bar{height:8px}`（`layout.css:1105-1137`）。

**QuestionReview.tsx**
- Props：`questions`、`detail`（`:3-6`）。用 `Map` 按 `sectionTitle` 分组（`:11-16`），全局连续编号 `let counter = 1`（`:18`、`:35`）。
- 结构：**Fragment，无外层容器**（`<>…</>`）→ 每组 `.section`>`.section-head`（h2 + `.muted` 正确率）+ `.quiz-list`>`.quiz-item glass-card review ok|bad|skipped`（`:38`）> `.quiz-stem`（`.quiz-index`+题干）、`.quiz-options`>`.quiz-option right|wrong`（**`<div>` 不是 button**，`:51`）、`.quiz-explanation`（未作答时前缀 `未作答 · ` `:61`）。
- 正确答案/用户选择用 `<em className="quiz-tag">正确答案</em>` / `你选的`（`:54-55`）。
- 无障碍：0 button、0 aria-label；正确/错误**只靠颜色 + border-color**（`layout.css:1650-1658`），无图标、无文字标记在选项本身上（有 `.quiz-tag` 文字标签，但 `正确答案` 是唯一文本标识，被选项自身文字覆盖前的语义靠 `title` 无）。
- 尺寸：`.quiz-index{min-width:22px;height:22px}`、`.quiz-option-key{width:22px;height:22px}`、`.quiz-tag{font-size:10px}`。

**QuizQuestions.tsx**
- Props：`items`、`answers`、`onSelect`、`startNumber=1`（`:3-9`）。
- 结构：`.quiz-list` → `.quiz-item glass-card`（`:22`）> `.quiz-stem`（`.quiz-index` = `startNumber+index`）、可选 `.quiz-type`（`:27`）、`.quiz-options`>`<button className={\`quiz-option${chosen===optionIndex?' chosen':''}\`}>`（`:30-37`）内含 `.quiz-option-key`（`String.fromCharCode(65+index)`）+ 选项文字。
- 无障碍：1 button×N，**0 aria-label**；选中态只靠 `.chosen` 类 + 边框色（`layout.css:1645-1648`），**无 `aria-pressed`、无 `role="radiogroup"`、无 `aria-checked`**。
- 尺寸：同上 22px 圆形 key。

**Sprout.tsx**
- Props：`stage`、`size=72`（`:1-4`）；`s = Math.min(4, Math.max(0, stage))`（`:7`）。
- 内联 `<svg width={size} height={size} viewBox="0 0 120 120" className="sprout" aria-hidden="true">`（`:9`），按 stage 递进渲染：`.sprout-pot` 圆（`:10`）、`.sprout-stem` 路径（`:11`）、3 条 `.sprout-leaf`（`s>=1/2/3`，`:12-14`）、`.sprout-bloom` 圆（`s>=4`，`:15`）。
- 无障碍：`aria-hidden="true"`（**无 `role="img"`、无 `<title>`、无替代文字**）。
- 尺寸：`size` 写死传入——`App.tsx:120` 72、`App.tsx:130` 34、`App.tsx:143` 64、`TodayPage.tsx:57` 默认 72、`TodayPage.tsx:85` 64；`viewBox` 固定 120×120 保证缩放不失真。`.sprout` **类无样式**，颜色全靠 `theme.css:161-179`。

**IeltsObjectiveRunner.tsx**（雅思阅读/听力共用答题器）
- Props（导出接口）：`storageKey`、`durationMinutes`、`title`、`note?`、`backTo`、`submitPath`、`sections: RunnerSection[]`（`:24-32`）；`RunnerSection = {id,title,text?,transcript?,questions}`（`:14-22`）。
- 结构：`.page.exam-page` → `.exam-bar.glass-card`（`<Link to={backTo} className="run-back">` + `雅思`、`.exam-bar-info`：`<strong>{title}</strong>` + `<span className={timer.remaining===0?'error-text':'muted'}>剩余 {formatClock(timer.remaining)} · 已答 {answered}/{allIds.length}</span>`）、`{note && <p className="muted">}`、`sections.map` 产出 `.section`（`.section-head`、可选 `<details className="glass-card reading-passage" open><summary>阅读原文</summary>`、可选同构的 `听力文稿（音频待接入）`、`QuizQuestions`）、`.exam-actions`>`.btn.btn-primary.btn-block.btn-large` `交卷`、`BottomSheet`（`.exam-summary` 已答/未答/用时、`.field`>`.input.select` 关联习惯、`.sheet-actions`）。行 92-189。
- 路由：`useNavigate`（`:44`）、`Link to={backTo}`（`:95`）、`navigate(\`/english/ielts/attempt/${id}\`,{replace:true})`（`:83`）。
- 状态：**本组件无 loading / 空态**（由 `IeltsReadingPage`/`IeltsListeningPage` 的 `if (!test)` 承担）；错误 toast `交卷失败，请稍后再试`（`:85`）。无骨架屏。答案持久化在 `storageKey`（`:47`）。
- 按钮：3 个 —— `交卷`（`:141-144`）、`继续答题`（`:180`）、`确认交卷/交卷中…` + `disabled={submitting}`（`:183-185`）。**0 aria-label**。
- 无障碍：`.exam-bar-info span` 无 tabular-nums（考试倒计时会跳宽）；图标 `ArrowLeft/ClipboardCheck` lucide（`:3`）；**无 h1**；`.exam-summary strong` 有 tabular-nums（`layout.css:1565`）。
- 尺寸：`.exam-page{gap:16px}`（`layout.css:1507-1509`）；sticky `.exam-bar`（`top:calc(48px + env(safe-area-inset-top))`）与 sticky `.exam-actions`（`bottom:calc(84px + env(safe-area-inset-bottom))`）。

---

## 9. 附：核对过的方法与工具事实

- `client/src` 下 `.tsx` 文件共 **33 个**（20 页 + 13 组件），另有 3 个 CSS、`api.ts`、`types.ts`、`main.tsx`、6 个 hook、9 个 lib。
- 全仓 grep 结果：`skeleton|shimmer|骨架` **0**；`tabular-nums|fontVariantNumeric` 在 TSX **0**、在 CSS **10**（全在 layout.css）；`env(safe-area-inset` 在 TSX **0**、在 CSS **8**；`<button` 共 **83**，`aria-label` 共 **15**（含 `App.tsx:133`）。
- 内联 `style={{}}` 共 **9** 处，全在组件与 Run 页，且全是动态值（百分比/传入尺寸/硬编码颜色 3 处）。
- `.spin`（`glass.css:486-494`）与 `.success-text` 中的 `.spin` 定义了但**没有任何 TSX 使用**；即项目中不存在任何转圈 loading。
- 路由 `navigate(-1)` / `history.back()` / `useNavigationType` **全仓 0 处**。
