/**
 * 测试插件 3 - 边缘案例
 * 测试各种特殊的 API 使用模式
 */

import * as baosky from '@baosky/plugin';
import { window, workspace, commands, Uri, Position, Range, Disposable } from '@baosky/plugin';

export function activate(context: baosky.PluginContext) {
    console.log('Plugin Edge is activating');

    // 1. 使用解构导入的 API
    window.showInformationMessage('Using destructured import');
    const config = workspace.getConfiguration();
    commands.registerCommand('edge.test', () => {});

    // 2. 直接使用类构造函数
    const pos1 = new Position(1, 0);
    const pos2 = new Position(2, 0);
    const range = new Range(pos1, pos2);

    // 3. 使用静态方法的多种方式
    const uri1 = Uri.file('/path/file.txt');
    const uri2 = Uri.parse('file:///path/file.txt');
    const uri3 = Uri.from({ scheme: 'file', path: '/path' });

    // 4. 链式调用
    const uri4 = Uri.file('/path').with({ scheme: 'https' });

    // 5. 访问属性后再调用方法
    const editor = window.activeTextEditor;
    if (editor) {
        const doc = editor.document;
        const text = doc.getText();
        const uri = doc.uri;
        const fileName = uri.fsPath;
    }

    // 6. 使用命名空间的事件
    const disposable1 = window.onDidChangeActiveTextEditor(e => {});
    const disposable2 = workspace.onDidChangeConfiguration(e => {});
    const disposable3 = workspace.onDidChangeWorkspaceFolders(e => {});

    // 7. 使用可选参数的多种情况
    workspace.getConfiguration();  // 0 个参数
    workspace.getConfiguration('section');  // 1 个参数
    workspace.getConfiguration('section', null);  // 2 个参数

    // 8. 使用枚举的多种方式
    const type1 = baosky.SelectionType.Cursor;
    const type2 = baosky.SelectionType.Range;

    // 9. 使用 Disposable 的不同构造方式
    const disp1 = new Disposable(() => {});
    const disp2 = Disposable.create(() => {});
    const disp3 = Disposable.from(disp1, disp2);

    // 10. 使用动态属性访问（虽然不推荐）
    const windowObj: any = baosky.window;
    const activeEditor = windowObj['activeTextEditor'];

    // 11. 调用重载函数的不同方式
    window.showInformationMessage('msg');
    window.showInformationMessage('msg', 'item1');
    window.showInformationMessage('msg', 'item1', 'item2');
    window.showInformationMessage('msg', { modal: true }, 'item1');

    // 12. 使用 workspace 的各种 API
    const folders = workspace.workspaceFolders;
    const name = workspace.name;
    const rootPath = workspace.rootPath;

    // 13. 注册多种类型的命令
    commands.registerCommand('edge.simple', () => {});
    commands.registerCommand('edge.withArgs', (arg1, arg2) => {
        return arg1 + arg2;
    });

    const obj = {
        method: function(this: any) {
            console.log(this);
        }
    };
    commands.registerCommand('edge.withThis', obj.method, obj);

    context.subscriptions.push(
        disposable1,
        disposable2,
        disposable3,
        disp1
    );
}

export function deactivate() {
    console.log('Plugin Edge is deactivating');
}
