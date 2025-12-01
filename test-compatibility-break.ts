/**
 * 测试不兼容场景
 *
 * 这个脚本演示几种常见的不兼容场景
 */

import * as fs from 'fs';

// 创建测试数据

// 1. V1 API - getConfiguration 参数可选
const v1Api = {
    "version": "1.0.0",
    "generatedAt": new Date().toISOString(),
    "apis": {
        "workspace": {
            "name": "workspace",
            "kind": "namespace" as const,
            "namespace": {
                "getConfiguration": {
                    "name": "getConfiguration",
                    "kind": "function" as const,
                    "signature": {
                        "parameters": [
                            {
                                "name": "section",
                                "type": "string",
                                "optional": true  // V1: 参数是可选的
                            }
                        ],
                        "returnType": "WorkspaceConfiguration"
                    }
                }
            }
        }
    }
};

// 2. V2 API - getConfiguration 参数变为必需
const v2Api = {
    "version": "2.0.0",
    "generatedAt": new Date().toISOString(),
    "apis": {
        "workspace": {
            "name": "workspace",
            "kind": "namespace" as const,
            "namespace": {
                "getConfiguration": {
                    "name": "getConfiguration",
                    "kind": "function" as const,
                    "signature": {
                        "parameters": [
                            {
                                "name": "section",
                                "type": "string",
                                "optional": false  // V2: 参数变为必需 - 不兼容！
                            }
                        ],
                        "returnType": "WorkspaceConfiguration"
                    }
                }
            }
        }
    }
};

// 3. 插件使用 - 没有传递参数
const pluginUsage = {
    "pluginId": "test-plugin",
    "pluginVersion": "1.0.0",
    "usedApis": [
        {
            "apiName": "workspace",
            "usageType": "call" as const,
            "memberPath": ["getConfiguration"],
            "fullPath": ["workspace", "getConfiguration"],
            "parameterCount": 0,  // 插件没有传递参数
            "locations": [
                {
                    "file": "src/extension.ts",
                    "line": 42
                }
            ]
        }
    ],
    "generatedAt": new Date().toISOString()
};

// 保存测试数据
fs.writeFileSync('./test-v1-api.json', JSON.stringify(v1Api, null, 2));
fs.writeFileSync('./test-v2-api.json', JSON.stringify(v2Api, null, 2));
fs.writeFileSync('./test-plugin-usage.json', JSON.stringify(pluginUsage, null, 2));

console.log('✅ 测试数据已生成:');
console.log('  - test-v1-api.json (section 参数可选)');
console.log('  - test-v2-api.json (section 参数必需 - 不兼容！)');
console.log('  - test-plugin-usage.json (调用时未传参数)');
console.log('\n运行: npx ts-node compatibility-checker.ts --v1 test-v1-api.json --v2 test-v2-api.json --usage test-plugin-usage.json');
