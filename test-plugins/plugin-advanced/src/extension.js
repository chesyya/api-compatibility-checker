/**
 * 测试插件 2 - 高级 API 使用
 * 使用更多高级功能
 */

const baosky = require('@baosky/plugin');

function activate(context) {
    console.log('Plugin Advanced is activating');

    // 1. 使用函数重载 - showInformationMessage 的不同重载
    baosky.window.showInformationMessage('Simple message');
    baosky.window.showInformationMessage('Message with items', 'Option1', 'Option2');
    baosky.window.showInformationMessage('Message with modal', { modal: true }, 'OK', 'Cancel');

    // 2. 使用多个命名空间
    const version = baosky.version;
    const appName = baosky.env.appName;
    const language = baosky.env.language;

    // 3. 注册带 thisArg 的命令
    const handler = {
        execute: function(arg) {
            baosky.window.showInformationMessage(`Executed with: ${arg}`);
        }
    };
    baosky.commands.registerCommand('advanced.execute', handler.execute, handler);

    // 4. 使用 workspace 的多个 API
    const folders = baosky.workspace.workspaceFolders;
    const config = baosky.workspace.getConfiguration('advanced', null);
    const rootPath = baosky.workspace.rootPath;

    // 5. 使用枚举
    const selectionType = baosky.SelectionType.Cursor;
    const eol = baosky.EndOfLine.LF;

    // 6. 创建复杂的 Range 和 Selection
    const start = new baosky.Position(5, 10);
    const end = new baosky.Position(10, 20);
    const range = new baosky.Range(start, end);
    const selection = new baosky.Selection(5, 10, 10, 20);

    // 7. 使用 Uri 的多个静态方法
    const fileUri = baosky.Uri.file('/path/to/file.txt');
    const parsedUri = baosky.Uri.parse('file:///path/to/file.txt');
    const joinedUri = baosky.Uri.joinPath(fileUri, 'subdir', 'file.txt');

    // 8. 使用事件监听
    const listener1 = baosky.window.onDidChangeActiveTextEditor((editor) => {
        if (editor) {
            console.log('Active editor changed:', editor.document.fileName);
        }
    });

    const listener2 = baosky.window.onDidChangeTextEditorSelection((event) => {
        console.log('Selection changed');
    });

    // 9. 访问 window 的多个属性
    const terminals = baosky.window.terminals;
    const visibleEditors = baosky.window.visibleTextEditors;

    // 10. 使用 Disposable 的静态方法
    const disposables = baosky.Disposable.from(listener1, listener2);

    context.subscriptions.push(disposables);
}

function deactivate() {
    console.log('Plugin Advanced is deactivating');
}

module.exports = { activate, deactivate };
