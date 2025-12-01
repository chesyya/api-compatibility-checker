/**
 * 测试插件 1 - 基础 API 使用
 * 使用最常见的 API
 */

const baosky = require('@baosky/plugin');

function activate(context) {
    console.log('Plugin Basic is activating');

    // 1. 注册命令 - 最基础的API
    const cmd1 = baosky.commands.registerCommand('basic.hello', () => {
        baosky.window.showInformationMessage('Hello from Basic Plugin!');
    });

    const cmd2 = baosky.commands.registerCommand('basic.warn', () => {
        baosky.window.showWarningMessage('This is a warning');
    });

    // 2. 获取配置
    const config = baosky.workspace.getConfiguration('basic');
    const setting = config.get('someSetting');

    // 3. 访问活动编辑器
    const editor = baosky.window.activeTextEditor;
    if (editor) {
        const document = editor.document;
        const selection = editor.selection;

        // 4. 使用 Position 和 Range
        const pos = new baosky.Position(0, 0);
        const range = new baosky.Range(pos, pos);
    }

    // 5. 使用 Uri
    const fileUri = baosky.Uri.file('/path/to/file.txt');

    // 6. 创建 Disposable
    const disposable = new baosky.Disposable(() => {
        console.log('Cleaning up');
    });

    context.subscriptions.push(cmd1, cmd2, disposable);
}

function deactivate() {
    console.log('Plugin Basic is deactivating');
}

module.exports = { activate, deactivate };
