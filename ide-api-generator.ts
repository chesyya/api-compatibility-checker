/**
 * 基于签名的 API 兼容性分析器
 *
 * 功能：
 * 1. 提取插件使用的 API 及其签名
 * 2. 从 IDE 的 theia.d.ts 生成 API 定义 JSON
 * 3. 比较签名，检查兼容性
 */

import { Project, Node } from 'ts-morph';
import * as path from 'path';
import * as fs from 'fs';

// ============================================================================
// 类型定义
// ============================================================================

/**
 * 函数/方法签名
 */
export interface FunctionSignature {
    parameters: ParameterInfo[];
    returnType: string;
    typeParameters?: string[];
}

/**
 * 参数信息
 */
export interface ParameterInfo {
    name: string;
    type: string;
    optional: boolean;
    defaultValue?: string;
}

/**
 * 属性信息
 */
export interface PropertyInfo {
    name: string;
    type: string;
    readonly: boolean;
    optional: boolean;
}

/**
 * API 定义（用于 IDE 声明）
 */
export interface ApiDefinition {
    name: string;
    kind: 'function' | 'class' | 'interface' | 'enum' | 'namespace' | 'type' | 'variable';
    signature?: FunctionSignature;
    signatures?: FunctionSignature[]; // 支持函数重载
    properties?: Record<string, PropertyInfo>;
    methods?: Record<string, FunctionSignature[]>; // 支持重载
    constructors?: FunctionSignature[];
    enumValues?: string[];
    typeAlias?: string;
    namespace?: Record<string, ApiDefinition>;
}

/**
 * IDE API 声明
 */
export interface IdeApiDeclaration {
    version: string;
    generatedAt: string;
    apis: Record<string, ApiDefinition>;
}

/**
 * 插件 API 使用记录
 */
export interface PluginApiUsage {
    pluginId: string;
    pluginVersion: string;
    usedApis: UsedApiInfo[];
    generatedAt: string;
}

/**
 * 使用的 API 信息
 */
export interface UsedApiInfo {
    apiName: string;
    /** 使用的方式 */
    usageType: 'call' | 'construct' | 'property' | 'type';
    /** 访问的成员路径，如 ['commands', 'registerCommand'] */
    memberPath?: string[];
    /** 如果是函数调用，记录参数数量 */
    parameterCount?: number;
    /** 使用位置（用于错误报告） */
    locations: Array<{
        file: string;
        line: number;
    }>;
}

/**
 * 兼容性检查结果
 */
export interface CompatibilityResult {
    compatible: boolean;
    issues: CompatibilityIssue[];
    summary: {
        totalApis: number;
        compatibleApis: number;
        incompatibleApis: number;
        missingApis: number;
    };
}

/**
 * 兼容性问题
 */
export interface CompatibilityIssue {
    severity: 'error' | 'warning' | 'info';
    apiName: string;
    memberPath?: string[];
    issue: string;
    pluginUsage?: UsedApiInfo;
    ideDefinition?: ApiDefinition;
}

// ============================================================================
// IDE API 定义生成器
// ============================================================================

export class IdeApiDeclarationGenerator {
    private project: Project;

    constructor() {
        this.project = new Project({
            skipAddingFilesFromTsConfig: true,
        });
    }

    /**
     * 从 @theia/plugin 的 .d.ts 文件生成 API 声明
     */
    async generateDeclaration(theiaPluginPath?: string): Promise<IdeApiDeclaration> {
    // 查找 theia.d.ts 位置（或 plugin types 根目录）
    if (!theiaPluginPath) {
        try {
            const packagePath = require.resolve('@baosky/plugin/package.json');
            theiaPluginPath = path.dirname(packagePath);
        } catch {
            throw new Error('Cannot find @theia/plugin package');
        }
    }
    console.log("aaaaaaaaaaa", theiaPluginPath);

    // 候选目录集合：优先 src，其次 lib，再次根
    const candidateDirs = [
        path.join(theiaPluginPath, 'src'),
        path.join(theiaPluginPath, 'lib'),
        theiaPluginPath
    ];

    // 收集所有 .d.ts 文件（优先 src 下所有 .d.ts）
    const dtsFiles: string[] = [];
    for (const dir of candidateDirs) {
        if (!fs.existsSync(dir)) continue;
        // 递归查找 .d.ts
        const stack = [dir];
        while (stack.length) {
            const cur = stack.pop()!;
            const entries = fs.readdirSync(cur, { withFileTypes: true });
            for (const e of entries) {
                const full = path.join(cur, e.name);
                // console.dir(full)
                if (e.isDirectory()) {
                    if (e.name === 'node_modules' || e.name === '.git') continue;
                    stack.push(full);
                } else if (e.isFile() && full.endsWith('.d.ts')) {
                    console.dir(full)
                    dtsFiles.push(full);
                }
            }
        }
        // 如果在优先目录 (src) 找到文件，就使用这些文件（不再继续寻找更下级候选）
        if (dtsFiles.length > 0) break;
    }

    if (dtsFiles.length === 0) {
        throw new Error(`No .d.ts files found under ${theiaPluginPath} (checked src/, lib/, root)`);
    }

    // 日志
    console.log(`📖 解析 API 定义: found ${dtsFiles.length} .d.ts files`);

    // 把所有 .d.ts 添加到 project
    for (const f of dtsFiles) {
        try {
            // 如果已存在同一路径则返回已存在的 SourceFile，不会重复添加
            this.project.addSourceFileAtPathIfExists(f);
        } catch (err) {
            // 忽略单文件解析错误，但打印以便调试
            console.warn(`Warning: failed to add ${f}: ${String(err)}`);
        }
    }

    // 合并提取所有 .d.ts 中的导出到 apis
    const apis: Record<string, ApiDefinition> = {};

    // 遍历 project 中属该路径的所有 source files（只处理 .d.ts）
    const srcFiles = this.project.getSourceFiles().filter(sf => {
        const fp = sf.getFilePath();
        return fp.endsWith('.d.ts') && fp.startsWith(path.resolve(theiaPluginPath));
    });

    for (const sourceFile of srcFiles) {
        // 1) 处理 module / namespace 声明（例如: declare module '@baosky/plugin' { ... } 或 export module '@baosky/plugin' { ... }）
        const modules = sourceFile.getModules();
        for (const mod of modules) {
            const modName = mod.getName().replace(/['"]/g, '');
            // 只关注目标模块名称（可能是 "@baosky/plugin" 或其他）
            if (modName === '@baosky/plugin' || modName === '@theia/plugin' || modName === 'baosky' /* 宽松匹配 */) {
                const body = mod.getBody();
                if (Node.isModuleBlock(body)) {
                    this.extractFromModuleBlock(body, apis);
                }
            }
        }

        // 2) 处理顶层 export 声明（有些 d.ts 可能直接导出符号）
        const exported = sourceFile.getExportedDeclarations();
        for (const [name, decls] of exported) {
            for (const decl of decls) {
                // 跳过已经处理过的 module 声明
                if (Node.isModuleDeclaration(decl)) {
                    const modName = decl.getName().replace(/['"]/g, '');
                    if (modName === '@baosky/plugin' || modName === '@theia/plugin' || modName === 'baosky') {
                        // 这是目标模块，递归处理其内容
                        const body = decl.getBody();
                        if (Node.isModuleBlock(body)) {
                            this.extractFromModuleBlock(body, apis);
                        }
                        continue;
                    }
                }

                const apiDef = this.extractApiDefinition(name, decl);
                if (apiDef) {
                    apis[name] = { ...(apis[name] || {}), ...apiDef };
                }
            }
        }
    }

    // 读取版本
    const packageJsonPath = path.join(theiaPluginPath, 'package.json');
    const packageJson = fs.existsSync(packageJsonPath)
        ? JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'))
        : {};

    return {
        version: packageJson.version || 'unknown',
        generatedAt: new Date().toISOString(),
        apis
    };
}

    /**
     * 从 Module Block 中提取声明
     */
    private extractFromModuleBlock(body: any, apis: Record<string, ApiDefinition>): void {
        // 按名称分组收集所有声明（以处理函数重载）
        const declarationsByName = new Map<string, Node[]>();

        for (const stmt of body.getStatements()) {
            let apiName: string | undefined;
            let declaration: Node | undefined;

            if (Node.isVariableStatement(stmt)) {
                const decl = stmt.getDeclarations()[0];
                apiName = decl?.getName();
                declaration = decl;
            } else if (Node.isFunctionDeclaration(stmt) ||
                       Node.isClassDeclaration(stmt) ||
                       Node.isInterfaceDeclaration(stmt) ||
                       Node.isEnumDeclaration(stmt) ||
                       Node.isTypeAliasDeclaration(stmt) ||
                       Node.isModuleDeclaration(stmt)) {
                apiName = (stmt as any).getName && (stmt as any).getName();
                declaration = stmt;
            }

            if (apiName && declaration) {
                if (!declarationsByName.has(apiName)) {
                    declarationsByName.set(apiName, []);
                }
                declarationsByName.get(apiName)!.push(declaration);
            }
        }

        // 处理每个API名称的所有声明
        for (const [apiName, declarations] of declarationsByName) {
            // 如果有多个函数声明，说明是函数重载
            if (declarations.length > 1 && declarations.every(d => Node.isFunctionDeclaration(d))) {
                // 创建带有多个签名的函数定义
                const signatures = declarations.map(d => this.extractFunctionSignature(d));
                apis[apiName] = {
                    name: apiName,
                    kind: 'function',
                    signatures: signatures  // 存储所有重载
                } as any;
            } else {
                // 单个声明，正常处理
                const apiDef = this.extractApiDefinition(apiName, declarations[0]);
                if (apiDef) {
                    // 如果已存在，需要合并（特别是 namespace）
                    if (apis[apiName] && apiDef.kind === 'namespace' && apis[apiName].kind === 'namespace') {
                        // 合并 namespace
                        apis[apiName].namespace = {
                            ...(apis[apiName].namespace || {}),
                            ...(apiDef.namespace || {})
                        };
                    } else {
                        apis[apiName] = { ...(apis[apiName] || {}), ...apiDef };
                    }
                }
            }
        }
    }

    /**
     * 提取 API 定义
     */
    private extractApiDefinition(name: string, declaration: Node): ApiDefinition | null {
        // 函数
        if (Node.isFunctionDeclaration(declaration)) {
            return {
                name,
                kind: 'function',
                signature: this.extractFunctionSignature(declaration)
            };
        }

        // 类
        if (Node.isClassDeclaration(declaration)) {
            const constructors = declaration.getConstructors().map(c =>
                this.extractFunctionSignature(c)
            );

            const methods: Record<string, FunctionSignature[]> = {};
            for (const method of declaration.getMethods()) {
                const methodName = method.getName();
                if (!methodName) continue; // Skip methods without names
                if (!methods[methodName]) {
                    methods[methodName] = [];
                }
                if (Array.isArray(methods[methodName])) {
                    methods[methodName].push(this.extractFunctionSignature(method));
                }
            }

            const properties: Record<string, PropertyInfo> = {};
            for (const prop of declaration.getProperties()) {
                const propName = prop.getName();
                properties[propName] = {
                    name: propName,
                    type: prop.getType().getText(),
                    readonly: prop.isReadonly(),
                    optional: prop.hasQuestionToken() || false
                };
            }

            return {
                name,
                kind: 'class',
                constructors,
                methods,
                properties
            };
        }

        // 接口
        if (Node.isInterfaceDeclaration(declaration)) {
            const methods: Record<string, FunctionSignature[]> = {};
            for (const method of declaration.getMethods()) {
                const methodName = method.getName();
                if (!methodName) continue; // Skip methods without names
                if (!methods[methodName]) {
                    methods[methodName] = [];
                }
                if (Array.isArray(methods[methodName])) {
                    methods[methodName].push(this.extractFunctionSignature(method));
                }
            }

            const properties: Record<string, PropertyInfo> = {};
            for (const prop of declaration.getProperties()) {
                const propName = prop.getName();
                properties[propName] = {
                    name: propName,
                    type: prop.getType().getText(),
                    readonly: prop.isReadonly(),
                    optional: prop.hasQuestionToken() || false
                };
            }

            return {
                name,
                kind: 'interface',
                methods,
                properties
            };
        }

        // 枚举
        if (Node.isEnumDeclaration(declaration)) {
            const enumValues = declaration.getMembers().map(m => m.getName());
            return {
                name,
                kind: 'enum',
                enumValues
            };
        }

        // 类型别名
        if (Node.isTypeAliasDeclaration(declaration)) {
            return {
                name,
                kind: 'type',
                typeAlias: declaration.getType().getText()
            };
        }

        // 命名空间
        if (Node.isModuleDeclaration(declaration)) {
            const namespace: Record<string, ApiDefinition> = {};
            const body = declaration.getBody();

            if (Node.isModuleBlock(body)) {
                // 使用 extractFromModuleBlock 来处理重载
                this.extractFromModuleBlock(body, namespace);
            }

            return {
                name,
                kind: 'namespace',
                namespace
            };
        }

        // 变量
        if (Node.isVariableDeclaration(declaration)) {
            return {
                name,
                kind: 'variable',
                typeAlias: declaration.getType().getText()
            };
        }

        return null;
    }

    /**
     * 提取函数签名
     */
/**
 * 提取函数签名（修复 MethodSignature 支持）
 */
private extractFunctionSignature(node: Node): FunctionSignature {
    let parameters: ParameterInfo[] = [];
    let returnType = 'void';
    let typeParameters: string[] = [];

    // MethodSignature 不被 isFunctionLikeDeclaration 识别，需要单独处理
    const isFunctionLike = Node.isFunctionLikeDeclaration(node) || Node.isMethodSignature(node);

    if (isFunctionLike) {
        // 类型参数
        const typeParams = node.getTypeParameters();
        typeParameters = typeParams.map(tp => {
            const constraint = tp.getConstraint();
            const defaultType = tp.getDefault();

            let paramStr = tp.getName();
            if (constraint) {
                paramStr += ` extends ${constraint.getText()}`;
            }
            if (defaultType) {
                paramStr += ` = ${defaultType.getText()}`;
            }

            return paramStr;
        });

        const typescript = require('typescript');
        const printer = typescript.createPrinter();
        const sourceFile = node.getSourceFile().compilerNode;
        const compilerNode = node.compilerNode as any;

        // 提取参数 - 使用编译器 API
        if ('parameters' in compilerNode && Array.isArray(compilerNode.parameters)) {
            parameters = compilerNode.parameters.map((param: any) => {
                // 参数名
                let name = 'unknown';
                if (param.name) {
                    if (param.name.escapedText) {
                        name = param.name.escapedText as string;
                    } else if (typeof param.name.text === 'string') {
                        name = param.name.text;
                    } else if (typescript.isIdentifier(param.name)) {
                        name = param.name.text;
                    }
                }

                // 类型
                let type = 'any';
                if (param.type) {
                    try {
                        type = printer.printNode(typescript.EmitHint.Unspecified, param.type, sourceFile);
                    } catch (error) {
                        console.warn(`⚠️  Failed to print type for parameter ${name}`);
                        // 后备：尝试获取类型文本
                        type = param.type.getText?.() || 'any';
                    }
                }

                // 可选
                const optional = !!param.questionToken || !!param.initializer;

                // 默认值
                let defaultValue: string | undefined;
                if (param.initializer) {
                    try {
                        defaultValue = printer.printNode(typescript.EmitHint.Unspecified, param.initializer, sourceFile);
                    } catch {
                        // 忽略
                    }
                }

                return { name, type, optional, defaultValue };
            });
        } else {
            // 后备方案：使用 ts-morph API
            const params = node.getParameters();
            parameters = params.map(param => {
                const name = param.getName();
                const typeNode = param.getTypeNode();
                const type = typeNode ? typeNode.getText() : 'any';
                const optional = param.hasQuestionToken() || param.hasInitializer();
                const defaultValue = param.getInitializer()?.getText();

                return { name, type, optional, defaultValue };
            });
        }

        // 返回类型
        if ('type' in compilerNode && compilerNode.type) {
            try {
                returnType = printer.printNode(typescript.EmitHint.Unspecified, compilerNode.type, sourceFile);
            } catch (error) {
                const returnTypeNode = node.getReturnTypeNode();
                if (returnTypeNode) {
                    returnType = returnTypeNode.getText();
                } else {
                    returnType = 'void';
                }
            }
        } else {
            const returnTypeNode = node.getReturnTypeNode();
            if (returnTypeNode) {
                returnType = returnTypeNode.getText();
            } else {
                returnType = 'void';
            }
        }
    }

    return {
        parameters,
        returnType,
        typeParameters: typeParameters.length > 0 ? typeParameters : undefined
    };
}

    /**
     * 保存声明到 JSON 文件
     */
    async saveDeclaration(declaration: IdeApiDeclaration, outputPath: string): Promise<void> {
        const json = JSON.stringify(declaration, null, 2);
        await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });
        await fs.promises.writeFile(outputPath, json, 'utf-8');
    }

    /**
     * 从 JSON 文件加载声明
     */
    async loadDeclaration(filePath: string): Promise<IdeApiDeclaration> {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        return JSON.parse(content);
    }
}
async function main() {
    const generator = new IdeApiDeclarationGenerator();
    // Use local plugin directory
    const pluginPath = path.join(__dirname, 'plugin');
    const ideDeclaration = await generator.generateDeclaration(pluginPath);
    const ideApiPath = `./ide-api-output-v3.json`;
    await generator.saveDeclaration(ideDeclaration, ideApiPath);
    console.log(`✅ IDE API 定义已生成: ${ideApiPath}`);
    console.log(`📊 共提取 ${Object.keys(ideDeclaration.apis).length} 个 API`);
}

main()
