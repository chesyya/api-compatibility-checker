# Baosky 插件开发实现步骤详解

## 一、核心实现机制

每个插件通过定义以下三个核心要素进行协同工作：

1. **激活事件（Activation Events）**
   - 控制插件的**加载时机**，实现延迟加载
   - 避免 `IDE` 启动时加载所有插件，提升性能
   - 按需激活插件功能模块
   * (更详细激活事件暂时可参考：https://code.visualstudio.com/api/references/activation-events)
2. **贡献点（Contribution Points）**

   - 通过静态声明插件 `IDE` 功能
   - 在 `package.json` 中定义插件的元数据
   - 配置用户可见的界面元素（命令/菜单/视图等）

   * (更详细贡献点暂时可参考：https://code.visualstudio.com/api/references/contribution-points)

3. **Baosky API**
   - 提供动态交互能力
   - 访问和操作 `Baosky` 运行时环境
   - 实现具体业务逻辑
   * (更详细 `API` 暂时可参考：https://code.visualstudio.com/api/references/vscode-api)

## 二、标准项目结构

## 三、示例

### 定义激活事件

在 `package.json` 中 `activationEvents` 字段配置

```json
  "activationEvents": [
    "*"
  ],
```

- 该插件在任何情况下都会被激活

### 定义贡献点

在 `package.json` 中 `contributes` 字段配置

```json
	"contributes": {
		"commands": [
			{
				"command": "catCoding.start",
				"title": "Start cat coding session",
				"category": "Cat Coding"
			},
			{
				"command": "catCoding.doRefactor",
				"title": "Do some refactoring",
				"category": "Cat Coding"
			}
		]
	},
```

### 定义其它元数据

1.在 `package.json` 中 `main` 字段配置入口路径

```json
  "main": "./out/extension.js",
```

2.在 `package.json` 中添加依赖

```json
   "@baosky/plugin": "alpha",
   "@baosky/plugin-plc": "alpha",
```

3.在 `package.json` 中 `engines` 字段添加插件依赖的引擎

```json
 "engines": {
   "baosky": "^1.0.0"
 },
```

### 编写项目入口文件 extension.ts

#### 插件激活流程

`Baosky` 插件的 `activate` 方法是插件的入口，主要负责初始化插件功能。

##### 显示欢迎信息

```typescript
baosky.window.showInformationMessage("Hello World from Baosky Plugin!");
```

此步骤在 `Baosky` 右下角弹出提示，表明插件已成功加载。

##### 检查 Webview 支持

```typescript
if (baosky.window.registerWebviewPanelSerializer) { ... }
```

`Baosky` 允许插件使用 `Webview` 面板（HTML 形式的 UI 组件），但不同版本支持的 API 可能不同。因此，需要检查 `registerWebviewPanelSerializer` 是否存在，以确保当前环境支持 Webview 状态管理。

#### 注册插件命令

`Baosky` 插件通常通过 `commands` 提供交互功能。在`contributes`定义的命令若要执行，都要通过 `baosky.commands.registerCommand` 注册具体实现

##### 注册 Webview 相关命令

```typescript
context.subscriptions.push(
  baosky.commands.registerCommand("catCoding.start", () => {
    CatCodingPanel.createOrShow(context.extensionUri);
  })
);
```

此代码注册 `catCoding.start` 命令，当用户执行该命令时，调用 `CatCodingPanel.createOrShow` 以创建或显示 `Webview` 界面。

另一个命令 `catCoding.doRefactor` 则用于执行 `Webview` 内部的某些逻辑，如代码重构:

```typescript
context.subscriptions.push(
  baosky.commands.registerCommand("catCoding.doRefactor", () => {
    if (CatCodingPanel.currentPanel) {
      CatCodingPanel.currentPanel.doRefactor();
    }
  })
);
```

#### `Webview` 面板的序列化

当 `Baosky` 关闭并重新打开时，插件需要恢复 `Webview`的状态。

```typescript
baosky.window.registerWebviewPanelSerializer(CatCodingPanel.viewType, {
  async deserializeWebviewPanel(
    webviewPanel: baosky.WebviewPanel,
    state: unknown
  ) {
    console.log(`Got state: ${state}`);
    webviewPanel.webview.options = getWebviewOptions(context.extensionUri);
    CatCodingPanel.revive(webviewPanel, context.extensionUri);
  },
});
```

`deserializeWebviewPanel` 方法用于恢复 `Webview` 面板。

`state` 参数包含上次关闭 `Webview`时存储的数据。

`getWebviewOptions` 用于配置 `Webview` 选项，如 `CSP` 策略。

`CatCodingPanel.revive` 负责恢复 `Webview` 面板。

#### 自动启动 Webview

在插件激活后，立即执行 `catCoding.start` 命令，让 `Webview` 界面自动弹出。

```typescript
baosky.commands.executeCommand("catCoding.start");
```

这样用户无需手动触发 `Webview`。

## 单元测试

通过 jest 模拟 `@baosky/plugin` API

- yarn add --save-dev jest @types/jest ts-jest：添加依赖
- 配置 jest.config.js
- 根目录下创建\_mocks\_/@baosky/plugin，在里面配置待模拟的 baosky API
