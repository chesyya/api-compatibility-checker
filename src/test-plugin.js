// test-slim.js — 精简版 API 使用测试（保留关键场景）

// ===== 1. 导入模式 =====
// CommonJS require - 命名空间与解构
const theia = require('@baosky/plugin');
const { commands, window } = require('@baosky/plugin');
// 解构重命名
const { Uri: MyUri } = require('@baosky/plugin');

// ES6 import（分析器若支持）
import { Disposable as Disp } from '@baosky/plugin';
import * as baosky from '@baosky/plugin';

// ===== 2. 基本调用与命名空间调用 =====
function basic() {
  // 解构直接调用
  commands.registerCommand('a.cmd', () => {});
  // 命名空间调用
  theia.window.showInformationMessage('hi');
  // 重命名/类方法
  const u = MyUri.file('/x');
}

// ===== 3. 构造与 new =====
function constructors() {
  const d = new Disp(() => {});
  const p = new theia.Position(1, 2);
}

// ===== 4. 属性与链式访问 =====
function props() {
  const e = theia.window.activeTextEditor;
  const cfg = theia.workspace.getConfiguration('editor');
}

// ===== 5. 下标/动态访问 =====
function dynamicAccess() {
  // 5.1 直接字面
  window['showInformationMessage']('literal bracket');

  // 5.2 常量引用（可静态解析）
  const prop = 'showWarningMessage';
  window[prop]('const bracket');

  // 5.3 混合命名空间 + 下标
  theia['window']['showErrorMessage']('mixed');

  // 5.4 二级动态（命名空间名和方法名都来自常量）
  const ns = 'commands';
  const m = 'registerCommand';
  theia[ns][m]('dyn.two', () => {});
}

// ===== 6. 局部遮蔽（不应被误报） =====
function shadowing() {
  const commands = { registerCommand() { /* local */ } };
  commands.registerCommand('local'); // 不该被识别为 @baosky/plugin
}

function paramShadow(window) {
  window.showInformationMessage('param shadow'); // 参数遮蔽，不是全局 theia.window
}

// ===== 7. module.exports / CommonJS 导出模式 =====
module.exports.activate = function(context) {
  theia.commands.registerCommand('mod.activate', basic);
};

module.exports.deactivate = function() {
  theia.window.showInformationMessage('bye');
};

// ===== 8. 深层命名空间（点访问） =====
function deepNamespace() {
  // 点访问链，解析第一个标识符为 baosky（命名空间导入）
  baosky.system.eventId.Browser.Disconnect;
}

// 运行部分测试，便于测试脚本直接执行
basic();
constructors();
props();
dynamicAccess();
shadowing();
deepNamespace();
