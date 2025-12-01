import * as theia from '@baosky/plugin';
export declare function testDirectCalls(): void;
export declare function testNamespaceCalls(): void;
export declare function testConstructors(): void;
export declare function testPropertyAccess(): void;
export declare function testCallbackUsage(): void;
export declare function testTypeReferences(): void;
export declare function testDestructuring(): void;
export declare function testConditionalUsage(): void;
export declare function testAsyncUsage(): Promise<void>;
export declare class TestExtension {
    private context;
    private disposables;
    constructor(context: theia.ExtensionContext);
    private handleCommand;
    get outputChannel(): theia.OutputChannel;
    static showMessage(msg: string): void;
    dispose(): void;
}
export declare function testAdvancedPatterns(): void;
export declare function testMixedScenarios(): Promise<void>;
export declare function testNonTargetImports(): void;
export declare function testComplexNesting(): Promise<void>;
export declare function activate(context: theia.ExtensionContext): {
    exports: {
        testAPI: () => theia.Thenable<string | undefined>;
    };
};
export declare function deactivate(): void;
//# sourceMappingURL=test-plugin-sample.d.ts.map