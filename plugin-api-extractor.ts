// *****************************************************************************
// 通用版: 支持 TypeScript 和 JavaScript (CommonJS/ES6)
// 统一路径格式，确保能够精确定位 IDE API 声明
// *****************************************************************************

import { Project, SourceFile, Node, SyntaxKind } from 'ts-morph';
import * as path from 'path';
import * as fs from 'fs';

// ============================================================================
// 类型定义
// ============================================================================

export interface UsedApiInfo {
    // 顶层 API 名称 (对应 IDE 声明的 apis[apiName])
    apiName: string;

    // 使用类型
    usageType: 'call' | 'construct' | 'property' | 'type';

    // 从 apiName 向下的成员路径 (不包含 apiName)
    // 例如: commands.registerCommand -> memberPath = ['registerCommand']
    //      system.eventId.Browser.Disconnect -> memberPath = ['eventId', 'Browser', 'Disconnect']
    memberPath: string[];

    // 完整显示路径 (包含 apiName)
    fullPath: string[];

    // 参数数量
    parameterCount?: number;

    // 使用位置
    locations: Array<{
        file: string;
        line: number;
    }>;
}

export class PluginApiUsageExtractor {
    private project: Project;
    private readonly TARGET_MODULE: string;

    constructor(targetModule: string = '@baosky/plugin') {
        this.TARGET_MODULE = targetModule;
        this.project = new Project({
            skipAddingFilesFromTsConfig: true,
            compilerOptions: {
                allowJs: true,
                target: 99,
                module: 99,
            }
        });
    }

    async extractUsage(pluginPath: string): Promise<any> {
        const packageJsonPath = path.join(pluginPath, 'package.json');
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));

        const sourceFiles = this.collectSourceFiles(pluginPath);
        for (const file of sourceFiles) {
            this.project.addSourceFileAtPath(file);
        }

        const usedApis = new Map<string, UsedApiInfo>();

        for (const sourceFile of this.project.getSourceFiles()) {
            this.analyzeSourceFile(sourceFile, pluginPath, usedApis);
        }

        return {
            pluginId: packageJson.name || 'unknown',
            pluginVersion: packageJson.version || '0.0.0',
            usedApis: Array.from(usedApis.values()),
            generatedAt: new Date().toISOString()
        };
    }

    private collectSourceFiles(pluginPath: string): string[] {
        const files: string[] = [];
        const scanDirs = ['src'];

        for (const dir of scanDirs) {
            const fullPath = path.join(pluginPath, dir);
            if (fs.existsSync(fullPath)) {
                this.scanDirectory(fullPath, files);
            }
        }

        return files;
    }

    private scanDirectory(dir: string, files: string[], maxDepth = 10, currentDepth = 0): void {
        if (currentDepth > maxDepth) return;

        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                if (entry.name !== 'node_modules' && entry.name !== '.git') {
                    this.scanDirectory(fullPath, files, maxDepth, currentDepth + 1);
                }
            } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
                files.push(fullPath);
            }
        }
    }

    private analyzeSourceFile(sourceFile: SourceFile, pluginPath: string, usedApis: Map<string, UsedApiInfo>): void {
        const relativePath = path.relative(pluginPath, sourceFile.getFilePath());

        // 符号映射表
        const symbolTable = new Map<string, string>(); // 本地名 -> 原始名
        const namespaceImports = new Set<string>(); // 命名空间导入
        const destructuredSymbols = new Map<string, { namespace: string; property: string }>(); // 解构符号
        const localSymbols = new Set<string>(); // 局部符号
        const processedNodes = new Set<Node>();

        // ================================================================
        // 步骤 1: 分析 ES6 import 语句
        // ================================================================
        sourceFile.getImportDeclarations().forEach(importDecl => {
            if (importDecl.getModuleSpecifierValue() === this.TARGET_MODULE) {
                const defaultImport = importDecl.getDefaultImport();
                const namespaceImport = importDecl.getNamespaceImport();
                const namedImports = importDecl.getNamedImports();

                if (defaultImport) {
                    namespaceImports.add(defaultImport.getText());
                }
                if (namespaceImport) {
                    namespaceImports.add(namespaceImport.getText());
                }
                for (const namedImport of namedImports) {
                    const original = namedImport.getName();
                    const alias = namedImport.getAliasNode()?.getText() || original;
                    symbolTable.set(alias, original);
                }
            }
        });

        // ================================================================
        // 步骤 1.5: 分析 CommonJS require 语句
        // ================================================================
        sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration).forEach(varDecl => {
            const initializer = varDecl.getInitializer();
            if (!initializer || !Node.isCallExpression(initializer)) return;

            const expr = initializer.getExpression();
            if (!Node.isIdentifier(expr) || expr.getText() !== 'require') return;

            const args = initializer.getArguments();
            if (args.length === 0) return;

            const firstArg = args[0];
            if (!Node.isStringLiteral(firstArg)) return;

            const moduleName = firstArg.getLiteralValue();
            if (moduleName !== this.TARGET_MODULE) return;

            const nameNode = varDecl.getNameNode();

            // 处理命名空间导入: const theia = require('@baosky/plugin')
            if (Node.isIdentifier(nameNode)) {
                namespaceImports.add(nameNode.getText());
            }
            // 处理解构导入: const { commands, window } = require('@baosky/plugin')
            else if (Node.isObjectBindingPattern(nameNode)) {
                nameNode.getElements().forEach(element => {
                    const propertyName = element.getPropertyNameNode();
                    const bindingName = element.getNameNode();

                    if (!Node.isIdentifier(bindingName)) return;

                    const localName = bindingName.getText();
                    let originalProperty: string;

                    if (propertyName && Node.isIdentifier(propertyName)) {
                        originalProperty = propertyName.getText();
                    } else {
                        originalProperty = localName;
                    }

                    symbolTable.set(localName, originalProperty);
                });
            }
        });

        // ================================================================
        // 步骤 2: 分析 ES6 解构赋值
        // ================================================================
        sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration).forEach(varDecl => {
            const nameNode = varDecl.getNameNode();
            if (!Node.isObjectBindingPattern(nameNode)) return;

            const initializer = varDecl.getInitializer();
            if (!initializer) return;

            // 跳过已经在 CommonJS require 中处理的解构
            if (Node.isCallExpression(initializer)) {
                const expr = initializer.getExpression();
                if (Node.isIdentifier(expr) && expr.getText() === 'require') {
                    return;
                }
            }

            let sourceNamespace: string | undefined;

            if (Node.isIdentifier(initializer)) {
                const sourceName = initializer.getText();
                if (namespaceImports.has(sourceName)) {
                    sourceNamespace = sourceName;
                } else if (symbolTable.has(sourceName)) {
                    sourceNamespace = symbolTable.get(sourceName)!;
                }
            }

            if (!sourceNamespace) return;

            nameNode.getElements().forEach(element => {
                const propertyName = element.getPropertyNameNode();
                const bindingName = element.getNameNode();

                if (!Node.isIdentifier(bindingName)) return;

                const localName = bindingName.getText();
                let originalProperty: string;

                if (propertyName && Node.isIdentifier(propertyName)) {
                    originalProperty = propertyName.getText();
                } else {
                    originalProperty = localName;
                }

                destructuredSymbols.set(localName, {
                    namespace: sourceNamespace,
                    property: originalProperty
                });
            });
        });

        // ================================================================
        // 步骤 3: 收集局部符号
        // ================================================================
        sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration).forEach(varDecl => {
            const nameNode = varDecl.getNameNode();
            if (Node.isObjectBindingPattern(nameNode) || Node.isArrayBindingPattern(nameNode)) {
                return;
            }

            const name = varDecl.getName();
            if (destructuredSymbols.has(name)) return;

            if (this.isInFunctionScope(varDecl)) {
                localSymbols.add(name);
            }
        });

        sourceFile.getDescendantsOfKind(SyntaxKind.Parameter).forEach(param => {
            const nameNode = param.getNameNode();
            if (nameNode && Node.isIdentifier(nameNode)) {
                localSymbols.add(nameNode.getText());
            }
        });

        // ================================================================
        // 核心函数: 记录 API 使用
        // ================================================================
        const recordUsage = (
            apiName: string,
            memberPath: string[],
            type: UsedApiInfo['usageType'],
            line: number,
            paramCount?: number
        ) => {
            const fullPath = [apiName, ...memberPath];
            const key = `${apiName}:${fullPath.join('.')}:${type}`;

            if (!usedApis.has(key)) {
                usedApis.set(key, {
                    apiName,
                    usageType: type,
                    memberPath,
                    fullPath,
                    parameterCount: paramCount,
                    usageCount: 0,
                    locations: []
                });
            }

            const usage = usedApis.get(key)!;

            // 避免重复记录同一位置
            const isDuplicate = usage.locations.some(loc => loc.file === relativePath && loc.line === line);

            if (!isDuplicate) {
                usage.locations.push({ file: relativePath, line });
                usage.usageCount = usage.locations.length; // 更新总次数
            }
        };

        // ================================================================
        // 核心函数: 解析标识符来源
        // ================================================================
        const resolveIdentifier = (name: string, node: Node):
            { isFromTarget: false } | { isFromTarget: true; apiName: string; memberPath: string[] } => {

            // 1. 检查局部符号
            if (localSymbols.has(name)) {
                const scope = this.findEnclosingScope(node);
                if (scope && this.isLocallyDefined(name, scope)) {
                    return { isFromTarget: false };
                }
            }

            // 2. 检查解构符号
            // const { commands: cmds } = theia
            // 使用 cmds 时: apiName = 'commands', memberPath = []
            if (destructuredSymbols.has(name)) {
                const { property } = destructuredSymbols.get(name)!;
                return {
                    isFromTarget: true,
                    apiName: property,
                    memberPath: []
                };
            }

            // 3. 检查命名导入
            // import { commands } from '@baosky/plugin'
            // 使用 commands 时: apiName = 'commands', memberPath = []
            if (symbolTable.has(name)) {
                return {
                    isFromTarget: true,
                    apiName: symbolTable.get(name)!,
                    memberPath: []
                };
            }

            // 4. 检查命名空间导入
            // import * as theia from '@baosky/plugin'
            // 使用 theia 时: 需要继续检查后续访问
            if (namespaceImports.has(name)) {
                return { isFromTarget: false }; // 需要调用者继续处理
            }

            return { isFromTarget: false };
        };

        // ================================================================
        // 步骤 4: 分析调用表达式
        // ================================================================
        sourceFile.getDescendantsOfKind(SyntaxKind.CallExpression).forEach(call => {
            if (processedNodes.has(call)) return;
            processedNodes.add(call);

            const expr = call.getExpression();

            if (Node.isPropertyAccessExpression(expr)) {
                const chain = this.getPropertyChain(expr);
                if (chain.length === 0) return;

                const first = chain[0];
                const resolved = resolveIdentifier(first, call);

                if (resolved.isFromTarget) {
                    // 情况 1: commands.registerCommand()
                    // chain = ['commands', 'registerCommand']
                    // resolved.apiName = 'commands', resolved.memberPath = []
                    // 最终: apiName = 'commands', memberPath = ['registerCommand']
                    const finalMemberPath = [...resolved.memberPath, ...chain.slice(1)];
                    recordUsage(resolved.apiName, finalMemberPath, 'call', call.getStartLineNumber(), call.getArguments().length);
                } else if (namespaceImports.has(first)) {
                    // 情况 2: theia.commands.registerCommand()
                    // chain = ['theia', 'commands', 'registerCommand']
                    // 最终: apiName = 'commands', memberPath = ['registerCommand']
                    if (chain.length >= 2) {
                        const apiName = chain[1];
                        const memberPath = chain.slice(2);
                        recordUsage(apiName, memberPath, 'call', call.getStartLineNumber(), call.getArguments().length);
                    }
                }
            } else if (Node.isIdentifier(expr)) {
                const name = expr.getText();
                const resolved = resolveIdentifier(name, call);

                if (resolved.isFromTarget) {
                    recordUsage(resolved.apiName, resolved.memberPath, 'call', call.getStartLineNumber(), call.getArguments().length);
                }
            }
        });

        // ================================================================
        // 步骤 5: 分析 new 表达式
        // ================================================================
        sourceFile.getDescendantsOfKind(SyntaxKind.NewExpression).forEach(newExpr => {
            if (processedNodes.has(newExpr)) return;
            processedNodes.add(newExpr);

            const expr = newExpr.getExpression();

            if (Node.isPropertyAccessExpression(expr)) {
                const chain = this.getPropertyChain(expr);
                if (chain.length === 0) return;

                const first = chain[0];
                const resolved = resolveIdentifier(first, newExpr);

                if (resolved.isFromTarget) {
                    const finalMemberPath = [...resolved.memberPath, ...chain.slice(1)];
                    recordUsage(resolved.apiName, finalMemberPath, 'construct', newExpr.getStartLineNumber(), newExpr.getArguments().length);
                } else if (namespaceImports.has(first)) {
                    if (chain.length >= 2) {
                        const apiName = chain[1];
                        const memberPath = chain.slice(2);
                        recordUsage(apiName, memberPath, 'construct', newExpr.getStartLineNumber(), newExpr.getArguments().length);
                    }
                }
            } else if (Node.isIdentifier(expr)) {
                const name = expr.getText();
                const resolved = resolveIdentifier(name, newExpr);

                if (resolved.isFromTarget) {
                    recordUsage(resolved.apiName, resolved.memberPath, 'construct', newExpr.getStartLineNumber(), newExpr.getArguments().length);
                }
            }
        });

        // ================================================================
        // 步骤 6: 分析属性访问 (仅叶子节点)
        // ================================================================
        sourceFile.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression).forEach(propAccess => {
            const parent = propAccess.getParent();

            // 排除已作为调用/构造处理的
            if (parent && (Node.isCallExpression(parent) || Node.isNewExpression(parent))) {
                if (parent.getExpression() === propAccess) return;
            }

            // 只处理叶子节点
            if (parent && Node.isPropertyAccessExpression(parent)) return;

            if (processedNodes.has(propAccess)) return;
            processedNodes.add(propAccess);

            const chain = this.getPropertyChain(propAccess);
            if (chain.length === 0) return;

            const first = chain[0];
            const resolved = resolveIdentifier(first, propAccess);

            if (resolved.isFromTarget) {
                const finalMemberPath = [...resolved.memberPath, ...chain.slice(1)];
                recordUsage(resolved.apiName, finalMemberPath, 'property', propAccess.getStartLineNumber());
            } else if (namespaceImports.has(first)) {
                if (chain.length >= 2) {
                    const apiName = chain[1];
                    const memberPath = chain.slice(2);
                    recordUsage(apiName, memberPath, 'property', propAccess.getStartLineNumber());
                }
            }
        });

        // ================================================================
        // 步骤 7: 分析动态属性访问 (ElementAccessExpression)
        // ================================================================
        sourceFile.getDescendantsOfKind(SyntaxKind.ElementAccessExpression).forEach(elemAccess => {
            if (processedNodes.has(elemAccess)) return;

            const parent = elemAccess.getParent();

            // 如果这个动态访问是另一个动态访问或属性访问的一部分,先不处理
            // 只处理最外层的访问
            if (parent && (Node.isElementAccessExpression(parent) || Node.isPropertyAccessExpression(parent))) {
                return;
            }

            // 如果是调用或构造表达式的一部分,可能在后续处理
            const isPartOfCall = parent && Node.isCallExpression(parent) && parent.getExpression() === elemAccess;
            const isPartOfConstruct = parent && Node.isNewExpression(parent) && parent.getExpression() === elemAccess;

            processedNodes.add(elemAccess);

            // 解析完整的访问链(包括点访问和动态访问的混合)
            const accessChain = this.parseAccessChain(elemAccess);
            if (accessChain.length === 0) return;

            const first = accessChain[0];
            if (first.type !== 'identifier') return;

            const resolved = resolveIdentifier(first.name, elemAccess);

            if (resolved.isFromTarget) {
                // 情况 1: commands['registerCommand']() 或 cmds['registerCommand']()
                const memberPath = this.extractMemberPath(accessChain.slice(1));
                const finalMemberPath = [...resolved.memberPath, ...memberPath];

                if (isPartOfCall && Node.isCallExpression(parent)) {
                    recordUsage(resolved.apiName, finalMemberPath, 'call', elemAccess.getStartLineNumber(), parent.getArguments().length);
                } else if (isPartOfConstruct && Node.isNewExpression(parent)) {
                    recordUsage(resolved.apiName, finalMemberPath, 'construct', elemAccess.getStartLineNumber(), parent.getArguments().length);
                } else {
                    recordUsage(resolved.apiName, finalMemberPath, 'property', elemAccess.getStartLineNumber());
                }
            } else if (namespaceImports.has(first.name)) {
                // 情况 2: theia.commands['registerCommand']() 或 theia['window'].showError()
                if (accessChain.length >= 2) {
                    const secondItem = accessChain[1];
                    if (secondItem.type === 'identifier' || secondItem.type === 'dynamic') {
                        const apiName = secondItem.name;
                        const memberPath = this.extractMemberPath(accessChain.slice(2));

                        if (isPartOfCall && Node.isCallExpression(parent)) {
                            recordUsage(apiName, memberPath, 'call', elemAccess.getStartLineNumber(), parent.getArguments().length);
                        } else if (isPartOfConstruct && Node.isNewExpression(parent)) {
                            recordUsage(apiName, memberPath, 'construct', elemAccess.getStartLineNumber(), parent.getArguments().length);
                        } else {
                            recordUsage(apiName, memberPath, 'property', elemAccess.getStartLineNumber());
                        }
                    }
                }
            }
        });
    }

    // ====================================================================
    // 辅助函数
    // ====================================================================

    private getPropertyChain(expr: Node): string[] {
        const chain: string[] = [];
        let current: Node | undefined = expr;

        while (current && Node.isPropertyAccessExpression(current)) {
            chain.unshift(current.getName());
            current = current.getExpression();
        }

        if (current && Node.isIdentifier(current)) {
            chain.unshift(current.getText());
        }

        return chain;
    }

    /**
     * 获取动态属性访问链 (ElementAccessExpression)
     * 例如: theia.commands['registerCommand'] 或 window[prop]
     */
    private getElementAccessChain(expr: Node): { identifiers: string[], hasDynamic: boolean } {
        const identifiers: string[] = [];
        let current: Node | undefined = expr;
        let hasDynamic = false;

        while (current) {
            if (Node.isElementAccessExpression(current)) {
                hasDynamic = true;
                current = current.getExpression();
            } else if (Node.isPropertyAccessExpression(current)) {
                identifiers.unshift(current.getName());
                current = current.getExpression();
            } else if (Node.isIdentifier(current)) {
                identifiers.unshift(current.getText());
                break;
            } else {
                break;
            }
        }

        return { identifiers, hasDynamic };
    }

    /**
     * 解析完整的访问链,支持点访问和动态访问的混合
     * 例如: theia.commands['registerCommand']
     *      theia['window'].showError
     *      theia[namespace][method]
     */
    private parseAccessChain(node: Node): Array<{ type: 'identifier' | 'dynamic', name: string }> {
        const chain: Array<{ type: 'identifier' | 'dynamic', name: string }> = [];
        let current: Node | undefined = node;

        while (current) {
            if (Node.isElementAccessExpression(current)) {
                // 动态访问: obj[prop]
                const argExpr = current.getArgumentExpression();
                if (argExpr) {
                    const propName = this.resolveDynamicProperty(argExpr, current);
                    if (propName) {
                        chain.unshift({ type: 'dynamic', name: propName });
                    } else {
                        // 无法解析的动态属性,放弃整个链
                        return [];
                    }
                }
                current = current.getExpression();
            } else if (Node.isPropertyAccessExpression(current)) {
                // 点访问: obj.prop
                chain.unshift({ type: 'identifier', name: current.getName() });
                current = current.getExpression();
            } else if (Node.isIdentifier(current)) {
                // 基础标识符
                chain.unshift({ type: 'identifier', name: current.getText() });
                break;
            } else {
                // 其他类型节点,无法继续解析
                break;
            }
        }

        return chain;
    }

    /**
     * 解析动态属性表达式
     */
    private resolveDynamicProperty(argExpr: Node, fromNode: Node): string | undefined {
        // 1. 字符串字面量: obj['prop']
        if (Node.isStringLiteral(argExpr)) {
            return argExpr.getLiteralValue();
        }

        // 2. 标识符: obj[varName]
        if (Node.isIdentifier(argExpr)) {
            const varName = argExpr.getText();
            return this.tryResolveConstant(varName, fromNode);
        }

        // 3. 属性访问: obj[config.propName]
        if (Node.isPropertyAccessExpression(argExpr)) {
            // 尝试解析简单的对象属性访问
            const text = argExpr.getText();
            return this.tryResolvePropertyAccess(text, fromNode);
        }

        // 4. 数组访问: obj[arr[0]]
        if (Node.isElementAccessExpression(argExpr)) {
            return this.tryResolveArrayAccess(argExpr, fromNode);
        }

        return undefined;
    }

    /**
     * 从访问链中提取成员路径
     */
    private extractMemberPath(chain: Array<{ type: 'identifier' | 'dynamic', name: string }>): string[] {
        return chain.map(item => item.name);
    }

    /**
     * 尝试解析常量值
     * 例如: const prop = 'showInformationMessage'; window[prop]
     */
    private tryResolveConstant(varName: string, fromNode: Node): string | undefined {
        const sourceFile = fromNode.getSourceFile();

        // 在当前位置之前查找变量声明
        const varDecls = sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration);

        for (const decl of varDecls) {
            // 检查变量名是否匹配
            if (decl.getName() !== varName) continue;

            // 检查声明是否在使用之前
            if (decl.getStartLineNumber() > fromNode.getStartLineNumber()) continue;

            const initializer = decl.getInitializer();

            // 只处理字符串字面量
            if (initializer && Node.isStringLiteral(initializer)) {
                return initializer.getLiteralValue();
            }
        }

        return undefined;
    }

    /**
     * 尝试解析属性访问表达式
     * 例如: const methods = { show: 'showInformationMessage' }; window[methods.show]
     */
    private tryResolvePropertyAccess(propertyPath: string, fromNode: Node): string | undefined {
        // 简化实现:只处理简单的 obj.prop 形式
        const parts = propertyPath.split('.');
        if (parts.length !== 2) return undefined;

        const [objName, propName] = parts;
        const sourceFile = fromNode.getSourceFile();

        // 查找对象声明
        const varDecls = sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration);

        for (const decl of varDecls) {
            if (decl.getName() !== objName) continue;
            if (decl.getStartLineNumber() > fromNode.getStartLineNumber()) continue;

            const initializer = decl.getInitializer();

            // 检查是否是对象字面量
            if (initializer && Node.isObjectLiteralExpression(initializer)) {
                const prop = initializer.getProperty(propName);
                if (prop && Node.isPropertyAssignment(prop)) {
                    const value = prop.getInitializer();
                    if (value && Node.isStringLiteral(value)) {
                        return value.getLiteralValue();
                    }
                }
            }
        }

        return undefined;
    }

    /**
     * 尝试解析数组访问
     * 例如: const props = ['showInformationMessage']; window[props[0]]
     */
    private tryResolveArrayAccess(elemAccess: Node, fromNode: Node): string | undefined {
        if (!Node.isElementAccessExpression(elemAccess)) return undefined;

        const arrayExpr = elemAccess.getExpression();
        const indexExpr = elemAccess.getArgumentExpression();

        if (!indexExpr || !Node.isIdentifier(arrayExpr)) return undefined;

        const arrayName = arrayExpr.getText();

        // 只处理数字字面量索引
        if (!Node.isNumericLiteral(indexExpr)) return undefined;

        const index = parseInt(indexExpr.getLiteralText(), 10);
        if (isNaN(index)) return undefined;

        const sourceFile = fromNode.getSourceFile();
        const varDecls = sourceFile.getDescendantsOfKind(SyntaxKind.VariableDeclaration);

        for (const decl of varDecls) {
            if (decl.getName() !== arrayName) continue;
            if (decl.getStartLineNumber() > fromNode.getStartLineNumber()) continue;

            const initializer = decl.getInitializer();

            // 检查是否是数组字面量
            if (initializer && Node.isArrayLiteralExpression(initializer)) {
                const elements = initializer.getElements();
                if (index >= 0 && index < elements.length) {
                    const element = elements[index];
                    if (Node.isStringLiteral(element)) {
                        return element.getLiteralValue();
                    }
                }
            }
        }

        return undefined;
    }

    private isInFunctionScope(node: Node): boolean {
        let current = node.getParent();
        while (current) {
            if (Node.isFunctionDeclaration(current) ||
                Node.isArrowFunction(current) ||
                Node.isFunctionExpression(current) ||
                Node.isMethodDeclaration(current)) {
                return true;
            }
            current = current.getParent();
        }
        return false;
    }

    private findEnclosingScope(node: Node): Node | undefined {
        let current = node.getParent();
        while (current) {
            if (Node.isBlock(current) ||
                Node.isFunctionDeclaration(current) ||
                Node.isArrowFunction(current) ||
                Node.isSourceFile(current)) {
                return current;
            }
            current = current.getParent();
        }
        return undefined;
    }

    private isLocallyDefined(name: string, scope: Node): boolean {
        const descendants = scope.getDescendants();

        for (const desc of descendants) {
            if (this.findEnclosingScope(desc) !== scope) continue;

            if (Node.isVariableDeclaration(desc) && desc.getName() === name) {
                return true;
            }

            if (desc.getKind() === SyntaxKind.Parameter) {
                const nameNode = desc.getFirstChildByKind(SyntaxKind.Identifier);
                if (nameNode && nameNode.getText() === name) {
                    return true;
                }
            }
        }

        return false;
    }

    async saveUsage(usage: any, outputPath: string): Promise<void> {
        const json = JSON.stringify(usage, null, 2);
        await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });
        await fs.promises.writeFile(outputPath, json, 'utf-8');
    }
}

// ============================================================================
// 使用示例
// ============================================================================

async function main() {
    const extractor = new PluginApiUsageExtractor();
    const pluginPath = '/workdir/utils/baosky-plugin-sample';
    const usage = await extractor.extractUsage(pluginPath);
    const outputPath = './pluginApi.json';
    await extractor.saveUsage(usage, outputPath);

    console.log('API 使用提取完成！');
    console.log(`总共发现 ${usage.usedApis.length} 个 API 使用`);
}

main();
