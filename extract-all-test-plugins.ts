/**
 * 批量提取所有测试插件的 API 使用情况
 */

import { PluginApiUsageExtractor } from './plugin-api-extractor';
import * as path from 'path';

async function main() {
    const testPlugins = [
        {
            name: 'plugin-basic',
            path: path.join(__dirname, 'test-plugins', 'plugin-basic'),
            output: './test-plugins/plugin-basic-usage.json'
        },
        {
            name: 'plugin-advanced',
            path: path.join(__dirname, 'test-plugins', 'plugin-advanced'),
            output: './test-plugins/plugin-advanced-usage.json'
        },
        {
            name: 'plugin-edge',
            path: path.join(__dirname, 'test-plugins', 'plugin-edge'),
            output: './test-plugins/plugin-edge-usage.json'
        }
    ];

    const extractor = new PluginApiUsageExtractor();

    console.log('=== 开始提取所有测试插件的 API 使用 ===\n');

    for (const plugin of testPlugins) {
        console.log(`📦 处理插件: ${plugin.name}`);
        console.log(`   路径: ${plugin.path}`);

        try {
            const usage = await extractor.extractUsage(plugin.path);
            await extractor.saveUsage(usage, plugin.output);

            console.log(`   ✅ 成功! 发现 ${usage.usedApis.length} 个 API 使用`);
            console.log(`   📁 输出: ${plugin.output}\n`);
        } catch (error) {
            console.error(`   ❌ 失败: ${error}`);
            console.log('');
        }
    }

    console.log('=== 提取完成 ===');
}

main().catch(console.error);
