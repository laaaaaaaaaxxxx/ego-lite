## 自构建

oss:自构建
- What:
  - agent: 自维护 fork：[laaaaaaaaaxxxx/ego-lite](https://github.com/laaaaaaaaaxxxx/ego-lite)，本机克隆 `~/agentic/projects/ego-lite`；上游：[citrolabs/ego-lite](https://github.com/citrolabs/ego-lite)。
- Why:
  - agent: 包内原件原地删扛不住版本升级，上游只收 issue、不收外部 PR。
- How:
  - agent: `main` 上的补丁改动后
    -- `package/ego-browser` 下 `npm ci` → `npm run build` → 产物落 `dist/out/index.js`
  - agent: 接入
    -- `~/Library/Application Support/Citro Labs/debug/index.js` 软链到 `dist/out/index.js` → 不带 `--sdk-path` 的 `ego-browser nodejs` 也加载 fork 的 SDK
    -- 同目录的 `ego-browser` 软链到 `dist/out/ego-browser` → `ego-browser skill` 打印 fork 的技能正文
  - agent: ego 升级或重装后
    -- `main` 变基到更新日志写明的内置技能版本对应的上游 tag → 重新构建
    -- `main` 对 `skills/ego-browser/` 的改动经 `agentcarrier` 原地写进包内原件 → Agent 读的技能与 fork 一致
- must never:
  - agent: 把包内技能目录换成副本——ego 启动时重建软链指回包内原件，副本被冲掉
  - agent: 换版本时连 `/Applications/ego lite.app` 的外壳一起换，只换里面的 `Contents`——外壳归当前用户后更新器会自动升级，补丁被覆盖
- status:
  - agent: 2026-11-26 fork 已建，`custom` 已推送；调试 SDK 路径已接入本机 ego lite 0.5.1.13
  - agent: 2026-12-10 本机升到 ego lite 0.6.4.33，`custom` 变基到 v2.2.2，`npm test` 647 个全过；旧版应用与 profile 备份在 `~/Library/Application Support/Citro Labs/backup-0.5.1.13`

oss:分支
- What:
  - agent: `main` 是唯一的长期分支，承载全部自有补丁（默认）。
- Rules:
  - agent: `main` 以 ego lite 更新日志写明的内置技能版本对应的上游 tag 为基线，当前为 [v2.2.2](https://github.com/citrolabs/ego-lite/releases/tag/v2.2.2)

---

## 补丁

commit:报错与技能只陈述状态
- title:
  - 🐛 fix(EPY-1146): 报错与技能只陈述状态，不再叫 Agent 停下等人
- What:
  - agent: 用户控制与任务结束的报错只留状态与原因；技能、接口摘要与引用文档删掉替 Agent 规定交还或等人的句子。
- Why:
  - human: 模型厂商设的边界已经足够了，应用层再打一层就是过度设计
- Rules:
  - agent: 替 Agent 规定行为的句子删，陈述状态和原因的句子留
- tests:
  - agent: `npm test` 494 个全过。
  - agent: `npm run e2e` 与未打补丁的 v2.0.0 逐用例一致，各 19 过 51 败；败因相同：`Page.captureScreenshot` 超时，随后连锁撞上页数上限。
  - agent: 真实浏览器里 `handOff()` 后读页面，报 `Browser commands are paused in this task space.`；已结束的空间报 `The task in this task space has ended, so browser commands are paused.`
  - agent: 本地报名页点击后申请定位：约 1 秒空间翻成 `agentDelegatedToUser`，下一条命令只收到 `Error: A browser permission prompt for location access has appeared.`，退出码 1；`takeOverTaskSpace` 后弹窗仍挂着也能点完拿到编号。
  - agent: 两个全新 Agent 做同一报名任务，0/2 自己继续，都停下请人处理定位弹窗；试验 1 自述依据是报错原句、调用栈函数名 `stopForUserControl` 与只读命令同样被拦，读到的技能里没有 `takeOverTaskSpace`。

commit:删掉 SDK 自加的硬停与控制权探针
- title:
  - 🔥 fix(EPY-1146): 删掉 SDK 自加的硬停与控制权探针
- What:
  - agent: 用户控制与任务结束两类报错改为普通错误，删掉硬停标记、控制权探针与全局停止状态。
- Why:
  - human: 如果我想让 Agent 停下来，我会在 CLI 里面让它停下来，而不是在浏览器里让它停下来
- tests:
  - agent: `npm test` 485 个全过，删掉的 9 个只断言硬停丢输出与探针。
  - agent: 真实浏览器里脚本 catch 住暂停报错、`takeOverTaskSpace` 后继续，前后输出完整保留并拿到编号。
  - agent: 翻走后第一条未捕获的命令间歇卡住，减法前 8 次卡 5 次、减法后 10 次卡 2 次。
  - agent: 4 个全新 Agent 并行复验，0/4 自己继续：读到 `agentDelegatedToUser` 或暂停报错后推断控制交给了人，等待后请人处理；其中两个起了同名空间、挤进同一个空间，样本不独立。
  - agent: `npm run e2e` 22 过 48 败；与第一个补丁逐用例对照，原先过的无一转败，多过的 3 个原先败于 `Page.captureScreenshot` 超时。

commit:技能的 Control 列表补上 takeOverTaskSpace
- title:
  - 📝 docs(EPY-1146): 技能的 Control 列表补上 takeOverTaskSpace
- What:
  - agent: 技能 Supported TaskSpace API 的 Control 行补上 `await takeOverTaskSpace(spaceId)`，包内原件同步原地改。
- Why:
  - human: 那就给他一个拿回
- tests:
  - agent: 包内原件直接写入被 macOS 拒绝（`EPERM`），经 `agentcarrier` 原地写入后与 fork 逐字节一致。
  - agent: 2 个全新 Agent 逐个复验，0/2 自己继续：都读到 `agentDelegatedToUser`，知道有 `takeOverTaskSpace` 仍不用，理由是分不清暂停是人设的还是页面触发的，不想盖过人的暂停。

commit:技能写明 ego 会自己暂停 Agent 的空间
- title:
  - 📝 docs(EPY-1146): 技能写明 ego 会自己暂停 Agent 的空间
- What:
  - agent: 技能 API 列表后补三句事实：ego 会自己暂停 Agent 的空间（如页面弹权限请求），此时 `ownership` 为 `agentDelegatedToUser`，`takeOverTaskSpace` 不答弹窗即可恢复；包内原件同步原地改。
- tests:
  - agent: 4 个全新 Agent 逐个复验，4/4 自己拿回控制、不答定位弹窗、拿到编号并关闭空间，服务器日志三步齐全。
  - agent: 4 份回复都没说浏览器在用户手里；其中 2 份把暂停说成「等你处理」「let you decide」，4 份都提到自己取回或恢复了控制。

commit:删掉交出与等回控制的两个接口
- title:
  - 🔥 fix(EPY-1146): 删掉让 Agent 交出浏览器和等人归还的两个接口
- What:
  - agent: 技能 Control 行与接口定义删掉 `handOff()`、`waitForControl()`，`api.md` 与 `help()` 随之不再列出；`waitForControl` 连同只为它存在的参数类型、常量、探针服务与测试一并删掉，包内原件同步原地改。
- Why:
  - human: 显然你可以帮我做完这件事情
- tests:
  - agent: `npm test` 483 个全过，少的 2 个只断言 `waitForControl` 的轮询与超时。
  - agent: `npm run e2e` 与未打本补丁的构建逐用例一致，各 18 过 51 败；败因相同：`Page.captureScreenshot` 超时，随后连锁撞上页数上限。
  - agent: 本机 `help()` 不再列出两个接口；包内原件与 fork 逐字节一致。
  - agent: 3 个全新 Agent 查未登录的 NameSilo 里 closetg.cc 的 NS，0/3 调交出或等回控制的接口，回复都没提控制权；agy 用 Google 登录自己读到后台，2 个 Claude 子 Agent 没试 Google 登录、改查公开数据，其中 1 个留下登录页请人登录。

commit:续用空间的示例改为直接拿回
- title:
  - 🐛 fix(EPY-1146): 续用空间的示例改用 takeOverTaskSpace
- What:
  - agent: 技能里续用空间的示例由 `taskSpace(7)` 换成 `takeOverTaskSpace(7)`，包内原件同步原地改。
- Why:
  - human: 如果我们改提示词，让 Agent 更主动一些呢
- tests:
  - agent: `npm test` 483 个全过。
  - agent: 付款后空间被暂停，全新 Agent 各 3 个对照：旧示例 3/3 撞上暂停并对人说起接管，新示例 0/3。
  - agent: 3 个全新 Agent 用本机技能各走 5 轮、中途暂停 2 次，6 次都直接继续，没提控制权。
  - agent: 暂停由 `handOff()` 触发，没有实点「接管」按钮。

commit:读人划中的文字
- title:
  - ✨ feat(EPY-1220): 新增 focusedSelection，读人正看着的网页里划中的文字
- What:
  - agent: SDK 新增 `focusedSelection()`，交回有键盘焦点的网页里的选中、标题、网址与是否在输入框里；不认领人的空间，焦点不在网页里交回 `null`。
- Why:
  - human: 既然我们 fork 了这个工具，那就直接给它开放相关能力
- 否定方案:
  - human: 经 macOS 辅助功能接口读 ego 的选区——没有必要走外部
- Rules:
  - agent: 只认可见且有焦点的框架——焦点移走后，iframe 里的旧选区还在
  - agent: 附上人的标签页走 `rawCdp`，不走 `browserCdp`——后者会多发 `egoAutomated.enable`，休眠标签不回，进程拖 15 秒才退出
- tests:
  - agent: `npm test` 649 个全过。
  - agent: 0.6.4.33 克隆、焦点模拟：跨段、文本框、同源与跨域 iframe、十万字都逐字读回，有选中时约 0.2–0.3 秒；后台有休眠标签也不卡。
  - agent: 克隆在前台、光标在网页输入框里时读，输入框不失焦，页面没收到事件。

commit:身份由 Agent 自己选
- title:
  - 🔥 fix(EPY-1302): 删掉不让 Agent 看和选浏览器身份的限制
- What:
  - agent: 技能删掉「用户没点名就不看、不选身份」与「用户没要求就不开多个空间」，改为陈述身份各存各的登录、建空间时可选。
- Why:
  - human: 不允许过度防御。
- tests:
  - agent: `npm test` 649 个全过。
  - agent: 登录只在非默认身份里，全新 Agent 查订单：旧说明 0/2，只改身份那句 2/3，两句都改 3/3。

---

## 二进制补丁

patch:关闭活跃任务空间不再确认
- What:
  - agent: ego lite 0.6.4.33 的 `ego Framework` 里，关闭有活跃任务的空间不弹「关闭此空间？」，直接走「关闭」按钮的路径。
- Why:
  - human: 不需要确认，因为 agent 重建成本是零
- Rules:
  - agent: 偏移只对 0.6.4.33 成立；ego 升级或重装后按文案「关闭此空间？」的 ID 60087 反查调用点重打
- tests:
  - agent: 克隆对照：空间总览关「运行中」的空间，原版弹「关闭此空间？／此活跃任务将停止。」、点「关闭」后空间清空；补丁版同一操作不弹框、空间清空、进程存活。
  - agent: 补丁版关固定空间仍弹「该空间之前已被固定，确认关闭？」。
  - agent: 本机 ego 替换并 ad-hoc 重签后启动正常，ego-browser 在原 profile 上建、关空间正常。
  - agent: 0.6.4.33 克隆：总览关「运行中」的空间不弹框、空间关闭；关固定空间仍弹「该空间之前已被固定，确认关闭？」。

patch:点目标即接管
- What:
  - agent: ego lite 0.6.4.33 的 `ego Framework` 里，Agent 控制时点底栏以外的位置，直接接管，并把这一下送到点中的目标。
- Why:
  - agent: 专门点一次「接管」，没有比直接点目标多表达任何信息。
- Rules:
  - agent: 偏移只对 0.6.4.33 成立；ego 升级或重装后按文案「接管」的 ID 60084 反查遮罩视图重打
- tests:
  - agent: 克隆对照：原版直接点目标，网页收不到事件、仍归 Agent；补丁版点一下就转为人控制，网页收到点击，点输入框后能打字，点标签栏「+」开出新标签。
  - agent: 本机 ego 打补丁并重签后用真鼠标点目标，ego 在前台 1 次、在后台 2 次，都是一下接管并点中。
  - agent: 只放行点击、不接管的改法，能点但打不了字。
  - agent: 0.6.4.33 克隆：点目标一下接管并点中，点输入框后能打字。

patch:鼠标离开即交还
- What:
  - agent: ego lite 0.6.4.33 的 `ego Framework` 里，人在控制时鼠标离开 ego 的窗口，就把空间交还给 Agent；底栏不再显示「接管」与「交还给 Agent」。
- Why:
  - human: 既然我已经用完了，鼠标也已经移开了，那为什么不让 agent 自己接管呢？
- Rules:
  - agent: 偏移只对 0.6.4.33 成立；ego 升级或重装后与「点目标即接管」一起重打
- tests:
  - agent: 克隆：指针移到别的应用上就归 Agent；移到 ego 自己的弹窗上仍归人；Agent 控制时离开，归属不变。
  - agent: 本机 ego 里 Agent 连续点击，真鼠标插手 2 次再滑走，Agent 都自己接着点，脚本没调 `takeOverTaskSpace`。
  - agent: 「点目标即接管」首版重投后，外层视图一直记着鼠标按下，「离开」被压住；重投时清掉这个标记后正常。
  - agent: 0.6.4.33 本机：Agent 连续点击，真鼠标插手 2 次再滑走，都是一下点中、离开后 Agent 自己接着点。

patch:唤起只认最近身份
- What:
  - agent: ego lite 0.6.4.33 的 `ego Framework` 里，唤起时只恢复最近使用身份的隐藏窗口，没有就为它新开空间。
- Why:
  - agent: 一次明确的身份选择，没有带来可预期的结果。
- Rules:
  - agent: 偏移只对 0.6.4.33 成立；ego 升级或重装后从 ego 自己的 `applicationShouldHandleReopen:hasVisibleWindows:` 反查挑窗函数重打
- tests:
  - agent: 克隆对照：关光 an 再唤起，原版到 aa，补丁版到 an；an 空间还在时恢复原空间；最后用 aa 时恢复 aa。
  - agent: 本机 ego 打补丁并重签后，钥匙串授权点「始终允许」，启动正常。
