"use strict";
// test-plugin-sample.ts
// 这个文件用于测试 PluginApiUsageExtractor 是否能正确提取各种 API 使用方式
// 说明
// commands.registerCommand 有 13个函数调用，1个属性引用
// window.showInformationMessage 有 12个函数调用，1个函数引用
// window.showWarningMessage 有 2个函数调用
// workspace.getConfiguration 有 4个函数调用
// workspace.findFiles 有 3个函数调用
// commands.executeCommand 有 10个函数调用
// window.createOutputChannel 有 2个函数调用
// commands.registerTextEditorCommand 有 1个函数调用
// Uri.file 有 3个函数调用
// window.activeTextEditor 有
//
Object.defineProperty(exports, "__esModule", { value: true });
exports.TestExtension = void 0;
exports.testDirectCalls = testDirectCalls;
exports.testNamespaceCalls = testNamespaceCalls;
exports.testConstructors = testConstructors;
exports.testPropertyAccess = testPropertyAccess;
exports.testCallbackUsage = testCallbackUsage;
exports.testTypeReferences = testTypeReferences;
exports.testDestructuring = testDestructuring;
exports.testConditionalUsage = testConditionalUsage;
exports.testAsyncUsage = testAsyncUsage;
exports.testAdvancedPatterns = testAdvancedPatterns;
exports.testMixedScenarios = testMixedScenarios;
exports.testNonTargetImports = testNonTargetImports;
exports.testComplexNesting = testComplexNesting;
exports.activate = activate;
exports.deactivate = deactivate;
// ============================================================================
// 1. 各种 import 方式
// ============================================================================
// 1.1 命名导入
const plugin_1 = require("@baosky/plugin");
// 1.2 命名导入 + 别名
const plugin_2 = require("@baosky/plugin");
// 1.3 命名空间导入
const theia = require("@baosky/plugin");
const plugin = require("@baosky/plugin");
// 1.4 默认导入
const baosky = require("@baosky/plugin");
// 1.6 动态导入（如果支持）
// const dynamicPlugin = await import('@baosky/plugin');
// ============================================================================
// 2. 直接 API 调用
// ============================================================================
function testDirectCalls() {
    // 2.1 直接调用命名导入的 API
    plugin_1.commands.registerCommand('test.command1', () => {
        console.log('Command 1');
    });
    // 2.2 使用别名调用
    plugin_2.commands.registerCommand('test.command2', () => {
        console.log('Command 2');
    });
    // 2.3 多级属性访问
    plugin_1.window.showInformationMessage('Hello');
    plugin_2.window.showWarningMessage('Warning');
    // 2.4 更深层级的访问
    plugin_1.workspace.getConfiguration('editor').get('fontSize');
    plugin_2.workspace.getConfiguration('files').update('autoSave', 'afterDelay');
}
// ============================================================================
// 3. 命名空间方式调用
// ============================================================================
function testNamespaceCalls() {
    // 3.1 通过命名空间访问
    theia.commands.registerCommand('test.ns1', () => { });
    theia.window.showErrorMessage('Error');
    theia.workspace.findFiles('**/*.ts');
    // 3.2 多个命名空间导入
    plugin.commands.executeCommand('test.execute');
    plugin.window.createOutputChannel('Test');
    // 3.3 默认导入方式
    baosky.commands.registerTextEditorCommand('test.editor', () => { });
}
// ============================================================================
// 4. 构造函数调用
// ============================================================================
function testConstructors() {
    // 4.1 直接使用类构造函数
    const uri1 = plugin_2.Uri.file('1');
    // 4.2 通过命名空间访问类
    const uri2 = theia.Uri.file('1');
    const position = new theia.Position(0, 0);
    const range = new theia.Range(0, 0, 10, 10);
    // 4.3 使用别名的类
    const myCustomUri = plugin_2.Uri.file('1');
}
// ============================================================================
// 5. 属性访问（不是方法调用）
// ============================================================================
function testPropertyAccess() {
    // 5.1 访问静态属性
    const activeEditor = theia.window.activeTextEditor;
    const workspaceFolders = theia.workspace.workspaceFolders;
    // 5.2 链式属性访问
    const config = plugin_1.workspace.getConfiguration();
    const autoSave = config.get('files.autoSave');
    // 5.3 访问枚举值
    const viewColumn = theia.ViewColumn.One;
    const diagnosticSeverity = theia.DiagnosticSeverity.Error;
}
// ============================================================================
// 6. 回调和闭包中的使用
// ============================================================================
function testCallbackUsage() {
    // 6.1 在回调中使用
    plugin_1.commands.registerCommand('test.callback', () => {
        plugin_1.window.showQuickPick(['Option 1', 'Option 2']).then(selected => {
            if (selected) {
                plugin_1.commands.executeCommand('test.selected', selected);
            }
        });
    });
    // 6.2 在事件监听器中使用
    plugin_1.workspace.onDidChangeConfiguration(e => {
        if (e.affectsConfiguration('editor.fontSize')) {
            plugin_1.window.showInformationMessage('Font size changed');
        }
    });
    // 6.3 嵌套使用
    theia.commands.registerCommand('test.nested', async () => {
        const input = await theia.window.showInputBox({
            prompt: 'Enter value'
        });
        if (input) {
            await theia.commands.executeCommand('test.process', input);
        }
    });
}
// ============================================================================
// 7. 类型引用（不是运行时调用）
// ============================================================================
function testTypeReferences() {
    // 7.1 作为类型注解
    let editor;
    let document;
    // 7.2 在函数签名中
    function processDocument(doc) {
        return new theia.Range(0, 0, 1, 1);
    }
    // 7.3 泛型类型
    const disposables = [];
    const configMap = new Map();
}
// ============================================================================
// 8. 解构使用
// ============================================================================
function testDestructuring() {
    // 8.1 解构命名空间
    const { commands: cmds, window: wnd } = theia;
    cmds.registerCommand('test.destructured', () => {
        wnd.showInformationMessage('Destructured');
    });
    // 8.2 从函数返回值解构
    const { activeTextEditor } = plugin_1.window;
    if (activeTextEditor) {
        activeTextEditor.edit(builder => {
            // do something
        });
    }
}
// ============================================================================
// 9. 条件和循环中的使用
// ============================================================================
function testConditionalUsage() {
    var _a;
    // 9.1 条件语句中
    if (plugin_1.window.activeTextEditor) {
        plugin_1.commands.executeCommand('editor.action.formatDocument');
    }
    else {
        plugin_1.window.showWarningMessage('No active editor');
    }
    // 9.2 三元表达式
    const message = plugin_1.workspace.workspaceFolders
        ? 'Has workspace'
        : 'No workspace';
    plugin_1.window.showInformationMessage(message);
    // 9.3 循环中使用
    (_a = plugin_1.workspace.workspaceFolders) === null || _a === void 0 ? void 0 : _a.forEach(folder => {
        theia.workspace.findFiles(`${folder.uri.path}/**/*.ts`);
    });
}
// ============================================================================
// 10. 异步使用
// ============================================================================
async function testAsyncUsage() {
    // 10.1 async/await
    const result = await plugin_1.window.showQuickPick(['A', 'B', 'C']);
    await plugin_1.commands.executeCommand('test.async', result);
    // 10.2 Promise 链
    theia.window.showInputBox({ prompt: 'Name' })
        .then(name => theia.commands.executeCommand('greet', name))
        .then(err => theia.window.showErrorMessage('a'));
    // 10.3 Promise.all
    await Promise.all([
        plugin_1.commands.executeCommand('cmd1'),
        plugin_1.commands.executeCommand('cmd2'),
        plugin_1.window.showInformationMessage('Processing...')
    ]);
}
// ============================================================================
// 11. 类成员中的使用
// ============================================================================
class TestExtension {
    // 11.1 构造函数中使用
    constructor(context) {
        this.context = context;
        this.disposables = [];
        this.disposables.push(theia.commands.registerCommand('test.class', this.handleCommand.bind(this)));
    }
    // 11.2 方法中使用
    handleCommand() {
        theia.window.showInformationMessage('Class command executed');
    }
    // 11.3 访问器中使用
    get outputChannel() {
        return theia.window.createOutputChannel('Test');
    }
    // 11.4 静态方法中使用
    static showMessage(msg) {
        theia.window.showInformationMessage(msg);
    }
    // 11.5 清理
    dispose() {
        theia.Disposable.from(...this.disposables).dispose();
    }
}
exports.TestExtension = TestExtension;
// ============================================================================
// 12. 高级模式
// ============================================================================
function testAdvancedPatterns() {
    // 12.1 函数作为参数
    function withProgress(task) {
        return theia.window.withProgress({
            location: theia.ProgressLocation.Notification,
            title: 'Processing'
        }, task);
    }
    // 12.2 柯里化
    const registerCmd = (id) => (handler) => {
        return theia.commands.registerCommand(id, handler);
    };
    // 12.3 装饰器模式（如果支持）
    function logCommand(target, propertyKey, descriptor) {
        const original = descriptor.value;
        descriptor.value = function (...args) {
            theia.window.showInformationMessage(`Executing ${propertyKey}`);
            return original.apply(this, args);
        };
    }
    // 12.4 工厂函数
    function createCommandHandler(message) {
        return () => theia.window.showInformationMessage(message);
    }
    theia.commands.registerCommand('test.factory', createCommandHandler('Factory message'));
}
// ============================================================================
// 13. 混合场景
// ============================================================================
async function testMixedScenarios() {
    // 13.1 链式调用
    plugin_1.workspace
        .getConfiguration('editor')
        .update('fontSize', 14, theia.ConfigurationTarget.Global)
        .then(() => plugin_1.window.showInformationMessage('Updated'));
    // 13.2 对象字面量中使用
    const config = {
        command: plugin_1.commands.registerCommand,
        showMessage: plugin_1.window.showInformationMessage,
        workspace: theia.workspace
    };
    config.command('aaaaaaaa', () => console.log());
    // 13.3 数组方法中使用
    ['cmd1', 'cmd2', 'cmd3'].forEach(id => {
        theia.commands.registerCommand(id, () => { });
    });
    // 13.4 扩展运算符
    const allCommands = [...await theia.commands.getCommands()];
}
// ============================================================================
// 14. 错误场景（应该不被检测）
// ============================================================================
function testNonTargetImports() {
    // 这些不应该被检测，因为不是从 @baosky/plugin 导入
    const fs = require('fs');
    const path = require('path');
    // 本地定义的同名对象
    const commands = {
        register: () => { }
    };
    commands.register(); // 这不应该被检测为 @baosky/plugin 的使用
    // 其他模块的导入
    // import { something } from 'other-module';
}
// ============================================================================
// 15. 复杂嵌套场景
// ============================================================================
async function testComplexNesting() {
    var _a;
    // 15.1 深度嵌套
    (_a = theia.workspace.workspaceFolders) === null || _a === void 0 ? void 0 : _a.forEach(folder => {
        theia.workspace.findFiles(`${folder.uri.path}/**/*.ts`).then(files => {
            files.forEach(file => {
                theia.workspace.openTextDocument(file).then(doc => {
                    theia.window.showTextDocument({}).then(editor => {
                        theia.commands.executeCommand('editor.action.formatDocument');
                    });
                });
            });
        });
    });
    // 15.2 复杂的条件逻辑
    const shouldExecute = theia.workspace.workspaceFolders &&
        theia.window.activeTextEditor &&
        ((await theia.languages.getDiagnostics()).length) === 0;
    if (shouldExecute) {
        theia.commands.executeCommand('test.complex');
    }
}
// ============================================================================
// 16. CommonJS require 方式（如果支持）
// ============================================================================
// const theiaRequire = require('@baosky/plugin');
// theiaRequire.commands.registerCommand('test.require', () => {});
// const { commands: reqCommands } = require('@baosky/plugin');
// reqCommands.executeCommand('test.destructure-require');
// ============================================================================
// 激活函数示例
// ============================================================================
function activate(context) {
    console.log('Extension activated');
    // 注册各种命令
    context.subscriptions.push(theia.commands.registerCommand('test.all', testDirectCalls), theia.commands.registerCommand('test.namespace', testNamespaceCalls), theia.commands.registerCommand('test.constructors', testConstructors));
    // 监听事件
    theia.workspace.onDidChangeTextDocument(e => {
        console.log('Document changed:', e.document.uri.toString());
    });
    return {
        exports: {
            testAPI: () => theia.window.showInformationMessage('API Test')
        }
    };
}
function deactivate() {
    theia.window.showInformationMessage('Extension deactivated');
    baosky.system.onEvent(baosky.system.eventId.Browser.Disconnect, () => { });
}
//# sourceMappingURL=test-plugin-sample.js.map