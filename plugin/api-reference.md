# Baosky Plugin API 参考文档

---

# platform namespace

平台特定功能，包含 PLC 系统相关操作、偏好设置、交叉引用、用户信息、工具栏注册等。

---

## platform.importPLCopen

```typescript
importPLCopen(targetUri: Uri, props: ImportProps): void
```

导入 PLCopen 文件数据到指定位置。

### 参数

| 参数 | 描述 |
|------|------|
| `targetUri: Uri` | 导入目标位置 |
| `props: ImportProps` | 导入配置，包含名称、命名空间、类型、变量等信息 |

### 返回值

`void`

### 参数设计

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 返回值 | `void` | 建议改为 `Promise<void>` 或返回导入结果，便于调用方处理异步操作和错误 |

### 所属空间

`platform`。

---

## platform.getSelection

```typescript
getSelection(): Promise<any>
```

获取当前选择内容。

### 参数

无

### 返回值

`Promise<any>` - 当前选择的内容。

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `Promise<any>` | 应定义具体的 Selection 类型，避免使用 `any` |

### 所属空间

`window`

---

## platform.gotoProblem

```typescript
gotoProblem(problem: ProblemLocation): Promise<void>
```

根据问题描述跳转到对应问题面板位置。

### 参数

| 参数 | 描述 |
|------|------|
| `problem: ProblemLocation` | 问题位置信息，包含描述、uri、位置范围 |

### ProblemLocation

| 属性 | 描述 |
|------|------|
| `desc: string` | 问题描述 |
| `uri: string` | 问题所在文件 uri |
| `position: Range` | 问题位置范围 |

### 返回值

`Promise<void>`

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 命名 | `desc` | 改为 `description`，避免缩写 |

### 所属空间

`platform`

---

## platform.getProblems

```typescript
getProblems(): Promise<[string, Diagnostic[]][]>
getProblems(resource: Uri): Promise<Diagnostic[]>
```

获取诊断问题信息。

### 参数

| 参数 | 描述 |
|------|------|
| `resource?: Uri` | 可选，指定资源 uri。不传则返回所有问题 |

### 返回值

- 无参数时：`Promise<[string, Diagnostic[]][]>` - 所有资源的问题列表
- 有参数时：`Promise<Diagnostic[]>` - 指定资源的问题列表

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 重载 | 两个重载返回不同类型 | 可考虑拆分为 `getAllProblems()` 和 `getProblems(resource)` 两个函数，语义更清晰 |

### 所属空间

`platform`。 `languages`，与诊断相关 API 保持一致。

---

## platform.registerPreferenceSettings

```typescript
registerPreferenceSettings<T extends BasePreferenceSchema>(schema: T): void
```

注册偏好设置项。

### 参数

| 参数 | 描述 |
|------|------|
| `schema: T` | 偏好设置配置，需继承 BasePreferenceSchema |

### BasePreferenceSchema 主要属性

| 属性 | 描述 |
|------|------|
| `path: PreferenceSchemaPath[]` | 配置项路径，首元素必须为 `{key: "plugin", displayName: "插件"}` |
| `title: string` | 配置项标题 |
| `settingKey: string` | 配置项唯一键 |
| `type?: string` | 组件类型：text、input、number-input、textarea、select |
| `checkable?: boolean` | 是否显示 checkbox |
| `defaultChecked?: boolean` | 默认勾选状态 |
| `description?: string` | 配置项描述 |
| `order?: number` | 排序优先级 |

### 返回值

`void`

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `void` | 建议返回 `Disposable`，便于注销设置项 |

### 所属空间

`platform`，

---

## platform.getPreferenceValue

```typescript
getPreferenceValue(settingKey: string, contentKey?: string): Promise<JSON | undefined>
```

获取偏好设置值。

### 参数

| 参数 | 描述 |
|------|------|
| `settingKey: string` | 设置项的唯一键 |
| `contentKey?: string` | 可选，内容键 |

### 返回值

`Promise<JSON | undefined>` - 设置值或 undefined。

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `JSON` | 改为 `JSONValue` 或泛型 `T`，`JSON` 是内置对象不应作为类型使用 |

### 所属空间

`platform`，

---

## platform.getPreferenceChecked

```typescript
getPreferenceChecked(settingKey: string): Promise<boolean | undefined>
```

获取偏好设置的勾选状态。

### 参数

| 参数 | 描述 |
|------|------|
| `settingKey: string` | 设置项的唯一键 |

### 返回值

`Promise<boolean | undefined>` - 勾选状态或 undefined。

### 所属空间

`platform`，

---

## platform.executeCrossReference

```typescript
executeCrossReference(params: CrossReferenceParam): Promise<CrossReferenceResponse | CrossRefTableDataType>
```

执行交叉引用查询。

### 参数

| 参数 | 描述 |
|------|------|
| `params: CrossReferenceParam` | 交叉引用参数，支持四种类型 |

### CrossReferenceParam 类型

| 类型 | 说明 | 特有属性 |
|------|------|----------|
| `DirectNameCorssReferenceParam` | 对对象进行交叉引用 | `plcName`, `symbolName`, `type: "DIRECT"` |
| `TextCrossReferenceParam` | 对 ST 内容进行交叉引用 | `uri`, `offset`, `length`, `type: "TEXT"` |
| `LDCrossReferenceParam` | 对 LD 内容进行交叉引用 | `uri`, `id`, `type: "LD"` |
| `TaskCrossReferenceParam` | 对任务进行交叉引用 | `plcName`, `symbolName`, `type: "TASK"` |

### 返回值

`Promise<CrossReferenceResponse | CrossRefTableDataType>` - 交叉引用结果。

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 命名 | `DirectNameCorssReferenceParam` | 修正拼写错误，改为 `DirectNameCrossReferenceParam` |

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | 联合类型 `CrossReferenceResponse \| CrossRefTableDataType` | 返回类型不确定，建议统一为一种类型，或根据输入参数类型明确返回类型 |

### 所属空间

`platform`，

---

## platform.getUserInfo

```typescript
getUserInfo(): Promise<UserInfo | undefined>
```

获取当前用户信息。

### 参数

无

### 返回值

`Promise<UserInfo | undefined>` - 用户信息或 undefined。

### UserInfo

| 属性 | 描述 |
|------|------|
| `user_id?: number` | 用户 ID |
| `username: string` | 用户名，唯一 |
| `status?: ESUserStatus` | 用户状态：active、inactive、suspended |
| `last_login?: string` | 上次登录时间 |
| `registered_at?: string` | 注册时间 |
| `password?: string` | 密码 |

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 命名 | `user_id`, `last_login`, `registered_at` | 改为驼峰命名 `userId`, `lastLogin`, `registeredAt`，保持命名风格一致 |
| 安全 | `password?: string` | 不应在 UserInfo 中包含密码字段 |

### 所属空间

`platform`。 `authentication`，与用户认证相关 API 保持一致。

---

## platform.isAdminUser

```typescript
isAdminUser(): boolean
```

判断当前用户是否为管理员。

### 参数

无

### 返回值

`boolean` - 是否为管理员。

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `boolean` | 与 `getUserInfo` 异步风格不一致，建议改为 `Promise<boolean>` |

### 所属空间

`platform`。 `authentication`，与用户认证相关 API 保持一致。

---

## platform.decorateInteractiveTarget

```typescript
decorateInteractiveTarget(target: InteractiveTarget): Promise<void>
```

装饰交互目标，用于高亮或标记特定 UI 元素。

### 参数

| 参数 | 描述 |
|------|------|
| `target: InteractiveTarget` | 交互目标配置 |

### InteractiveTarget

| 属性 | 描述 |
|------|------|
| `id: 'ROUTINE' \| 'DOWNLOAD' \| 'COMPILE'` | 目标 ID |
| `type: 'tabbar'` | 目标类型 |

### 返回值

`Promise<void>`

### 参数设计

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `id` 和 `type` 都是字面量类型 | 不便扩展，建议改为联合类型或枚举 |

### 所属空间

`platform`。 `window`，与 UI 装饰相关 API 保持一致。

---

## platform.sendRoutineInfo

```typescript
sendRoutineInfo(routineInfo: RoutineInfo): void
```

发送例程信息到信息面板。

### 参数

| 参数 | 描述 |
|------|------|
| `routineInfo: RoutineInfo` | 例程信息 |

### RoutineInfo

| 属性 | 描述 |
|------|------|
| `level: InfoLevel` | 信息级别：Error、Warning、Information |
| `message: string` | 消息内容 |
| `time: Date \| string \| number` | 时间 |
| `position?: string` | 位置 |

### 返回值

`void`

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `time: Date \| string \| number` | 类型过于宽泛，建议统一为 `Date` 或 `number`（时间戳） |

### 所属空间

`platform`，

---

## platform.registerToolbar

```typescript
registerToolbar(toolbarItems: ToolbarItem[]): Promise<Disposable[]>
```

向指定 widget 注册 toolbar 按钮。

### 参数

| 参数 | 描述 |
|------|------|
| `toolbarItems: ToolbarItem[]` | 要注册的工具栏按钮配置数组 |

### ToolbarItem

| 属性 | 描述 |
|------|------|
| `widgetType: WidgetType` | widget 类型，当前支持 `'PuTabToolbarFactoryType'` |
| `commands: string[]` | 按钮绑定的命令 ID 数组，通过 `commands.registerCommand` 注册获取 |
| `position.groupIdx?: number` | 按钮所属组索引，不设置时从右边开始 |
| `position.index: number` | 按钮在组内的位置，从右边开始计数 |

### 返回值

`Promise<Disposable[]>` - 返回 Disposable 数组，调用 `dispose()` 注销对应按钮。

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `type WidgetType = 'PuTabToolbarFactoryType'` | 字面量类型不便扩展，建议改为联合类型或枚举 |
| 命名 | `groupIdx` | 改为 `groupIndex`，避免缩写 |
| 命名 | `commands: string[]` | 若单命令场景，改为 `command: string`，命名与实际用途一致 |

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `Promise<Disposable[]>` | 可改为 `Promise<Disposable>`，内部聚合管理，简化调用方使用 |

### 所属空间

`platform`。 `window`，与其他 UI 注册 API（如 `registerTreeDataProvider`）保持一致。

---

## platform.gotoService

```typescript
gotoService(gotoOptions: GotoOptions): Promise<void>
```

跳转到指定服务。

### 参数

| 参数 | 描述 |
|------|------|
| `gotoOptions: GotoOptions` | 跳转配置 |

### GotoOptions

| 属性 | 描述 |
|------|------|
| `path: Uri` | 服务路径 |
| `options?: object` | 附加参数 |

### 返回值

`Promise<void>`

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `options?: object` | 应定义具体类型，避免使用 `object` |

### 所属空间

`platform`，

---

## platform.gotoHelp

```typescript
gotoHelp(route: string): Promise<void>
```

跳转到指定帮助页面。

### 参数

| 参数 | 描述 |
|------|------|
| `route: string` | 帮助页面路由 |

### 返回值

`Promise<void>`

### 所属空间

`platform`，

---

## platform.openDialog

```typescript
openDialog(dialogProps: DialogProps): Promise<void>
```

打开对话框。

### 参数

| 参数 | 描述 |
|------|------|
| `dialogProps: DialogProps` | 对话框配置 |

### DialogProps

| 属性 | 描述 |
|------|------|
| `props: LoadingPageDialogProps` | 弹窗参数 |
| `type: DialogType` | 弹窗类型，当前支持 `'loadingDialog'` |
| `loading?: LoadingFun` | 加载函数 |
| `epoch?: number` | 加载函数执行次数 |

### LoadingPageDialogProps 主要属性

| 属性 | 描述 |
|------|------|
| `title: string` | 弹窗标题 |
| `content: string` | 主要信息 |
| `styleType?: "detailed" \| "brief"` | 样式类型 |
| `total?: number` | 待加载项数量 |
| `showLoadingInfo?: boolean` | 是否显示加载信息 |
| `showProgressBar?: boolean` | 是否显示进度条 |

### 返回值

`Promise<void>`

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `type DialogType = 'loadingDialog'` | 字面量类型不便扩展，建议改为联合类型 |
| 结构 | `DialogProps.props` | 属性名 `props` 语义不清，建议改为 `dialogOptions` 或直接平铺到 DialogProps |

### 所属空间

`platform`。 `window`，与其他对话框 API 保持一致。

---

# projects namespace

项目管理功能，包含项目信息获取、节点管理、重构等操作。

---

## projects.countNode

```typescript
countNode(queryOptions: NodeObjectType[]): Promise<ProjectNodeCount[]>
```

统计项目节点数量。

### 参数

| 参数 | 描述 |
|------|------|
| `queryOptions: NodeObjectType[]` | 要查询的节点类型数组 |

### NodeObjectType

`'gvs' | 'udt' | 'iomapping' | 'program-unit' | 'task'`

### 返回值

`Promise<ProjectNodeCount[]>` - 各 PLC 的节点统计信息。

### ProjectNodeCount

| 属性 | 描述 |
|------|------|
| `plcName: string` | 所属 PLC 名称 |
| `pu: number` | program-unit 数量 |
| `task: number` | task 数量 |
| `iomapping: number` | iomapping 数量 |
| `gvs: number` | global variable set 数量 |
| `udt: number` | user-defined data type 数量 |

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型声明 | `Promis<ProjectNodeCount[]>` | 修正拼写错误，改为 `Promise` |
| 命名 | `queryOptions` | 改为 `nodeTypes`，更准确描述参数含义 |

### 所属空间

`projects`，

---

## projects.getCurrent

```typescript
getCurrent(): Promise<Project | undefined>
```

获取当前打开的项目。

### 参数

无

### 返回值

`Promise<Project | undefined>` - 当前项目信息或 undefined。

### Project

| 属性 | 描述 |
|------|------|
| `name: string` | 项目名称 |
| `author: string` | 作者 |
| `uri: string` | 项目 uri |
| `type: string` | 项目类型 |

### 所属空间

`projects`，

---

## projects.registerTreeNodeProvider

```typescript
registerTreeNodeProvider(provider: TreeNodeProvider): TreeNodeController
```

注册树节点提供者，在项目树中添加自定义节点。

### 参数

| 参数 | 描述 |
|------|------|
| `provider: TreeNodeProvider` | 树节点提供者 |

### TreeNodeProvider

需实现 `getNodeData(): TreeNodeData` 方法。

### TreeNodeData

| 属性 | 描述 |
|------|------|
| `id: string` | 节点唯一 ID |
| `name: string` | 节点名称 |
| `uri: Uri` | 节点 uri |
| `type: TreeNodeType` | 节点类型：'DIRECTORY' 或 'FILE' |
| `icon?: string` | 图标路径或 SVG 代码 |
| `order?: number` | 排序 |
| `commands?: string[]` | 右键菜单命令 |

### 返回值

`TreeNodeController` - 节点控制器，可调用 `remove()` 删除节点。

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `TreeNodeController` | 建议实现 `Disposable` 接口，与其他注册 API 返回值风格一致 |

### 所属空间

`projects`，

---

## projects.focusNode

```typescript
focusNode(path: string): Promise<void>
```

聚焦到指定路径的节点。

### 参数

| 参数 | 描述 |
|------|------|
| `path: string` | 节点路径 |

### 返回值

`Promise<void>`

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `path: string` | 建议改为 `Uri` 类型，与其他 API 保持一致 |

### 所属空间

`projects`，

---

## projects.doRefactor

```typescript
doRefactor(refactorOptions: RefactorOptions): void
```

执行代码重构。

### 参数

| 参数 | 描述 |
|------|------|
| `refactorOptions: RefactorOptions` | 重构配置 |

### RefactorOptions

| 属性 | 描述 |
|------|------|
| `name: string` | 新名称 |
| `targetPath: string` | 对象地址 |
| `target?: string` | 目标对象，重构单变量时需要 |
| `namespace?: string` | 命名空间 |

### 返回值

`void`

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 命名 | `name` | 改为 `newName`，更清晰表达重构后的名称 |

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `void` | 建议改为 `Promise<void>` 或 `Promise<RefactorResult>`，便于处理异步操作和获取结果 |

### 所属空间

`projects`，

---

## projects.saveProject

```typescript
saveProject(): void
```

保存当前项目。

### 参数

无

### 返回值

`void`

### 返回值

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `void` | 建议改为 `Promise<void>`，保存是异步操作，应返回 Promise |

### 所属空间

`projects`，

---

# system namespace

系统事件监听功能。

---

## system.onEvent

```typescript
onEvent(eventId: SystemEventIds, listener: (event) => void): Disposable
```

监听系统事件。

### 参数

| 参数 | 描述 |
|------|------|
| `eventId: SystemEventIds` | 事件 ID，从 `system.eventId` 获取 |
| `listener: (event) => void` | 事件监听回调函数 |

### 返回值

`Disposable` - 调用 `dispose()` 注销监听。

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 类型 | `listener: (event) => void` | `event` 参数类型为隐式 `any`，应定义具体事件类型或泛型 `<T>(event: T) => void` |

### 所属空间

`system`，

---

## system.eventId

系统事件 ID 常量对象。

### 事件类别

| 类别 | 事件 | 说明 |
|------|------|------|
| **Platform** | `PreferenceChanged` | 偏好设置变更 |
| **Compile** | `Before` | 编译前 |
| | `DirectiveFailure` | 指令失败 |
| | `OutOfMemory` | 内存溢出 |
| **Project** | `Create` | 项目创建 |
| | `WillOpen` | 项目即将打开 |
| | `DidOpen` | 项目已打开 |
| | `DidClose` | 项目已关闭 |
| | `DidDelete` | 项目已删除 |
| | `DidRemove` | 项目已移除 |
| | `SizeChange` | 项目大小变化 |
| | `ListChanged` | 项目列表变化 |
| | `MemberListUpdate` | 项目成员列表更新 |
| **Data** | `RealTypeChanged` | 实数类型变更 |
| | `Changed` | 数据变更 |
| | `Created` | 数据创建 |
| | `Deleted` | 数据删除 |
| | `Updated` | 数据更新 |
| | `LoadFinish` | 数据加载完成 |
| | `ClipboardUpdate` | 剪贴板更新 |
| | `DefaultNamespaceChanged` | 默认命名空间变更 |
| **File** | `FolderLoaded` | 文件夹加载成功 |
| | `FileLoaded` | 文件加载成功 |
| | `FileSaved` | 文件保存 |
| | `CopySuccess` | 文件复制成功 |
| | `MoveSuccess` | 文件移动成功 |
| **Tab** | `StartSubscribe` | 开始订阅 |
| | `StopSubscribe` | 停止订阅 |
| | `NotOpenAutoCloseDialog` | 未打开自动关闭对话框 |
| **Browser** | `Disconnect` | 浏览器断开 |
| | `Reconnect` | 浏览器重连 |
| **Session** | `Login` | 登录 |
| | `Logout` | 登出 |
| **Team** | `UserListUpdate` | 用户列表更新 |
| | `ListUpdate` | 团队列表更新 |
| | `MemberListUpdate` | 团队成员列表更新 |

### 参数

| 项目 | 当前设计 | 建议 |
|------|----------|------|
| 结构 | 嵌套对象常量 | 设计合理，分类清晰便于使用 |
| 命名 | 部分事件如 `Before`、`Changed` | 建议使用更完整的命名如 `BeforeCompile`、`DataChanged`，提高可读性 |
