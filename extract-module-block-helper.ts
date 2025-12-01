// Helper method to add to IdeApiDeclarationGenerator class

private extractFromModuleBlock(body: ModuleBlock, apis: Record<string, ApiDefinition>): void {
    for (const stmt of body.getStatements()) {
        // 只提取可导出的声明（函数/类/interface/enum/type/variable/module）
        // 在 module 块中，所有声明都被视为导出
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
            const apiDef = this.extractApiDefinition(apiName, declaration);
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
