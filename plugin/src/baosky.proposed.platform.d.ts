export module "@baosky/plugin" {
    export namespace platform {

        export function getSelection(): Promise<any>;

        //根据问题描述跳转对应问题面板位置
        export function gotoProblem(problem: ProblemLocation): Promise<void>;

        export function getProblems(): Promise<[string, baosky.Diagnostic[]][]>;

        export function getProblems(resource: Uri): Promise<baosky.Diagnostic[]>;

        //根据资源uri获取问题信息
        export function getProblems(resource?: Uri): Promise<baosky.Diagnostic[] | [string, baosky.Diagnostic[]][]>;

        export function registerPreferenceSettings<T extends BasePreferenceSchema>(schema: T): void;

        export function getPreferenceValue(settingKey: string, contentKey?: string): Promise<JSON | undefined>;

        export function getPreferenceChecked(settingKey: string): Promise<boolean | undefined>;

        /**
         * @description 获取项目路径 
         */
        export function getProjectPath(): Promise<baosky.Uri>
        /**
         * @description 获取项目信息 
         */
        export function getProjectInfo(): Promise<baosky.projects.ProjectObject>;
        /**
         * @description 通过子节点路径获取设备参数 
         */
        export function getDeviceParamsByPath(uri: baosky.Uri): Promise<DeviceParams>;
        /**
         * @description 通过plc名字获取设备路径 
         */
        export function getDevicePathByName(name: string): Promise<baosky.Uri>;
        /**
         * @description 通过设备路径获取某个指定类型的object的路径 
         */
        export function getChildPathByDevice(uri: baosky.Uri, objectType: baosky.CoreObject): Promise<baosky.Uri | undefined>;
        /**
         * @description 获取当前plc的数据模型版本 
         */
        export function getModelVersion(name: string): Promise<number>;
        /**
         * @description 获取当前打开项目的应用版本 
         */
        export function getAppVersion(): Promise<number>;
        /**
         * @description 往device Container里面加载对象 
         */
        export function loadObject(deviceName: string, path: string | URI, options?: LoadOptions, ctx?: DataContext): Promise<void>;
        /**
         * @description 卸载device Container里面的path相关所有对象 
         */
        export function unloadObject(deviceName: string, path: string | URI): void;
        /**
         * @description 往device Container里面重载对象  
         */
        export function reloadObject(deviceName: string, path: string | URI, options?: LoadOptions, ctx?: DataContext): Promise<void>;
        /**
         *@description  重载container
         */
        export function reloadContainer(path: baosky.Uri, newPath?: baosky.Uri): Promise<void>;

        /* 	插件path的第一个元素必须{key: "plugin", displayName: "插件"}，否则会注册失败
            path: [
            { key: "plugin", displayName: "插件" },
            {key: "preference_plugin", displayName: '个性化插件'}
        ],
        */
        export interface PreferenceSchemaPath {
            key: string,
            displayName: string
        }

        /**
         * 加载选项
         * @date 10/11/2023 - 12:36:52 AM
         * @author 沈杰
         *
         * @export
         * @interface LoadOptions
         * @typedef {LoadOptions}
         */
        export interface LoadOptions {
            /**
             * 是否递归。
             * @date 10/11/2023 - 8:06:23 AM
             * @author 沈杰
             *
             * @type {?boolean}
             */
            recursion?: boolean;
            /**
             * 回调
             * @author 胡雪纯
             *
             * @param {URI} path
             * @param {?("start" | "end")} [type]
             * @param {?FileStat} [stat]
             */
            callback?(path: URI, type?: CallBackType, stat?: FileStat): void;
        }

        /**
         *
         */
        export interface DataContext {
            parentData?: DataPair;
            parentPath?: URI;
            parentType?: Identifier<any>[];
        }

        /**
         * 天行业务对象基类。
         */
        export class ESObject {
            [props: string]: any;
            /**
             * 业务对象版本号，在通过反序列化器创建对象或者工厂类创建对象时，保证为其设置版本号。
             * 默认版本号与当前项目的项目列表中设置的业务模型版本号一致。
             */
            @field({
                defaultValue: 0
            })
            modelVersion = 0;
        }

        /**
         * 对象元数据。
         */
        export interface IndexMeta {
            /**
             * 约束。
             */
            // identifier?: Identifier<any>;
            identifiers?: Identifier<any>[];
            name?: string;
            id?: string;
            /**
             * 源路径。
             */
            src?: URI;
            /**
             * 判定重复方法。
             */
            predicate?: (obj: IndexMeta) => boolean;
        }
        export namespace IndexMeta {
            /**
             * 是否包含ID。
             */
            export function contains(identifier: Identifier<any>, identifiers?: Identifier<any>[]): boolean {
                if (!identifiers) {
                    return false;
                }
                return identifiers.some((i) => i === identifier);
            }
        }

        /**
         * 核心对象。
         * @date 8/29/2023 - 2:23:28 AM
         */
        export class CoreObject implements IndexMeta {
            public identifiers?: Identifier<any>[];
            protected readonly coreProps: Map<string, any> = new Map();
            protected readonly extendProps: Map<string, any> = new Map();
            public src?: URI;

            private _objectType?: symbol;
            /**
             * get
             */
            public get objectType(): symbol | undefined {
                //TODO:后续删除this.identifiers[0]
                return this._objectType ?? (this.identifiers ? this.identifiers[0] as symbol : undefined);
            }
            /**
             * set
             */
            public set objectType(value: symbol | undefined) {
                this._objectType = value;
            }

            /**
             * Description placeholder
             * @date 8/29/2023 - 2:48:59 AM
             * @author 沈杰
             *
             * @public
             * @template T
             * @param {string} key
             * @param {T} value
             */
            public setExtend<T>(key: string, value: T): void {
                this.extendProps.set(key, value);
            }

            /**
             * Description placeholder
             * @date 8/29/2023 - 2:46:02 AM
             * @author 沈杰
             *
             * @public
             * @template T
             * @param {string} key
             * @returns {(T |undefined)}
             */
            public getExtend<T>(key: string, defaultValue?: T | (() => T)): T | undefined {
                let value = this.extendProps.get(key);
                if (value !== undefined) {
                    return value as T;
                } else if (typeof defaultValue === "function") {
                    value = defaultValue.apply(null);
                } else {
                    value = defaultValue
                }
                this.extendProps.set(key, value);
                return value;
            }

            /**
            * Description placeholder
            * @date 8/29/2023 - 4:01:34 AM
            * @author 沈杰
            *
            * @public
            * @template T
            * @param {string} key
            * @returns {(T|undefined)}
            */
            public getProp<T>(key: string): T | undefined {
                const value = this.coreProps.get(key);
                if (value) {
                    return value as T;
                } else {
                    return undefined;
                }
            }

            /**
             * Description placeholder
             * @date 8/29/2023 - 3:59:56 AM
             * @author 沈杰
             *
             * @public
             * @param {string} key
             * @param {string} value
             */
            public setProp<T>(key: string, value: T): void {
                this.coreProps.set(key, value);
            }
        }

        export interface SelectPreferenceSchema extends BaoskyComponentPreferenceSchema {
            type: "select";
            /**
             * @description 默认值  是选项的value
             */
            defaultValue?: string;
            /**
             * @description 下拉选项 必填
             */
            options: BaoskyPreferenceSelectOptionType[];
        }

        export interface BaoskyPreferenceSelectOptionType {
            label: string;
            value: string;
        }

        export interface BaoskyComponentPreferenceSchema extends BasePreferenceSchema {
            type: string;
            /**
             * @description 默认值
             */
            defaultValue?: JSONValue;
        }

        export interface NumberInputPreferenceSchema extends BaoskyComponentPreferenceSchema {
            type: "number-input";
            /**
             * @description 是否支持浮点数
             */
            supportReal?: boolean;
            /**
             * @description 校验用户输入  是否显示tooltip提示
             */
            // validate?: (str: number) => BaoskyPreferenceValidateTooltip | undefined;
            /**
             * @description 默认值
             */
            defaultValue?: number;
        }

        export interface BasePreferenceSchema {
            /**
             * @description 配置项的路径 例如[{key:"routine",displayName:"常规"}]
             */
            path: PreferenceSchemaPath[]
            /**
             * @description 配置项的标题 例如 title:"自动保存项目"
             */
            title: string,
            /**
             * @description 是否显示checkbox
             */
            checkable?: boolean;
            /**
             * @description 默认勾选
             */
            defaultChecked?: boolean;
            /**
             * @description 配置项的键 保证唯一
             */
            settingKey: string,
            /**
             * @description 配置项的描述
             */
            description?: string,
            /**
             * @description 路径的排序
             */
            pathOrder?: number,
            /**
             * @description 配置项优先级顺序  用于相同路径下的排序
             */
            order?: number,
            /**
             * @description 内容的组件类型  "text" | "input" | "number-input" | "textarea"
             */
            type?: string
        }

        /**
         * 当前设备参数
         */
        export interface DeviceParams {
            name: string;
            path: URI;
        }

        //task交叉引用结果
        export interface CrossRefTableDataType {
            rowNum: number;
            identifyName: string;
            referenced?: string;
            callOn?: FilterOptionType;
            context?: string;
            position?: string;
            type?: string;
            showType?: string;
            range?: Range;
            graphID?: string;
            note?: string;
            address?: string;
            isIndent: boolean; //是否缩进
            uri?: URI;
            options?: any; //其他参数
        }

        enum FilterOptionType {
            ALL = "a",
            DECLARE = "b",
            WRITE = "c",
            READ = "d",
            CALL = "e",
            READ_AND_WRITE = "f",
            BIND = "g"
        }

        //交叉引用结果
        export interface CrossReferenceResponse {
            error: string;
            projectName?: string;
            referenceName?: string;
            contentList?: CrossReferenceResult[];
        }

        enum CrossReferenceAccessType {
            DECLARE = 0,
            TYPE_DECLARE = 1,
            CALL = 2,
            READ = 3,
            WRITE = 4,
            READ_WRITE = 5,
            UNKNOW = 6,
        }
        interface CrossReferenceResult {
            symbolName: string;
            locationName: string;
            accessType: CrossReferenceAccessType;
            uri: string;
            context: {
                content: string;
            };
            position: {
                offset: number;
                length: number;
            };
            range: Range;
            elementType: string;
            comment: string;
            graphID?: string;
            graphTitle?: string;
            fullElementType?: string;
        }

        //交叉引用参数
        export type CrossReferenceParam = DirectNameCorssReferenceParam | TextCrossReferenceParam | LDCrossReferenceParam | TaskCrossReferenceParam;

        //对对象进行交叉引用
        interface DirectNameCorssReferenceParam { //包括：单个PU、任意表格区内的变量或数据类型
            plcName: string;
            symbolName: string;
            type: "DIRECT";
        }
        //对ST内容进行交叉引用
        interface TextCrossReferenceParam { //包括：PU（ST）编辑区内的某段内容
            uri: Uri;
            type: "TEXT";
            offset: number;
            length: number;
        }
        //对LD内容进行交叉引用
        interface LDCrossReferenceParam { //包括：PU（LD）编辑区内的某个元素
            uri: Uri;
            type: "LD";
            id: string;
        }

        //对任务进行交叉引用
        interface TaskCrossReferenceParam { //包括：单个Task
            plcName: string;
            symbolName: string;
            // description: string;
            type: "TASK";
        }

        export function executeCrossReference(params: CrossReferenceParam): Promise<CrossReferenceResponse | CrossRefTableDataType>;

        export type UserInfo = {
            /**
             * 用户ID
            */
            user_id?: number;
            /**
             * 用户名，唯一
             */
            username: string;
            /**
             * 用户状态，'active', 'inactive', 'suspended'
             */
            status?: ESUserStatus;
            /**
             * 上次登录时间
             */
            last_login?: string;
            /**
             * 注册时间
             */
            registered_at?: string;
            /**
             * 密码
             */
            password?: string
        }
        export function getUserInfo(): Promise<UserInfo | undefined>;

        export function isAdminUser(): boolean;

        export type InteractiveTarget = {
            readonly id: 'ROUTINE' | 'DOWNLOAD' | 'COMPILE';
            readonly type: 'tabbar'
            // 未来可以扩展
            // readonly payload?: unknown;
        };

        export function decorateInteractiveTarget(target: InteractiveTarget): Promise<void>;


        export enum InfoLevel {
            ERROR = "Error",
            WARNING = "Warning",
            INFORMATION = "Information"
        }

        export class RoutineInfo {
            /**
             * 信息类型
             */
            readonly level: InfoLevel;
            /**
             * 消息
             */
            readonly message: string;
            /**
             * 时间
             */
            readonly time: Date | string | number;
            /**
             * 位置
             */
            readonly position?: string;
        }

        export function sendRoutineInfo(routineInfo: RoutineInfo): void;

        // baosky 中widget的业务类型
        export type WidgetType = 'PuTabToolbarFactoryType'

        export type ToolbarItem = {
            // widget type
            readonly widgetType: WidgetType;
            // 按钮绑定的一组命令
            readonly commands: string[];
            // 按钮注册位置
            readonly position: {
                // 按钮所属组，不设置时从右边开始注册，index从右边开始计数
                readonly groupIdx?: number,
                // 按钮在组内的位置
                readonly index: number
            }
        }

        // 向指定widget注册toolbar按钮
        export function registerToolbar(toolbarItems: ToolbarItem[]): Promise<Disposable[]>;

        export interface TreeNodeController extends NodeController<TreeNodeProvider> { };

        export type GotoOptions = {
            /**
             * service path
            */
            readonly path: Uri,

            /**
             * additional parameters
            */
            readonly options?: object
        }

        /**
         * goto dataType
        */
        export function gotoService(gotoOptions: GotoOptions): Promise<void>;

        /**
         * 跳转到指定route页面
        */
        export function gotoHelp(route: string): Promise<void>;

        export type DialogProps = {
            /**
             * 弹窗参数
             */
            props: LoadingPageDialogProps,

            /**
             * 弹窗类型
            */
            type: DialogType

            /**
             * 创建loading弹窗时需传入加载函数
             */
            loading?: LoadingFun;
            /**
             * 创建loading弹窗时需传入加载函数的执行次数
            */
            epoch?: number;
        }
        type LoadingFun = (func: (item: string | string[]) => Promise<void>) => Promise<void>;

        export async function openDialog(dialogProps: DialogProps): Promise<void>;
    }

    /**
    * 可创建的弹窗类型
    */
    type DialogType = 'loadingDialog';

    type DialogProps = LoadingPageDialogProps;

    interface CommonDialogProps {
        readonly title: string;
        /**
         * Determines the maximum width of the dialog in pixels.
         * Default value is undefined, which would result in the css property 'max-width: none' being applied to the dialog.
         */
        maxWidth?: number;
        /**
         * Determine the word wrapping behavior for content in the dialog.
         * - `normal`: breaks words at allowed break points.
         * - `break-word`: breaks otherwise unbreakable words.
         * - `initial`: sets the property to it's default value.
         * - `inherit`: inherit this property from it's parent element.
         * Default value is undefined, which would result in the css property 'word-wrap' not being applied to the dialog.
         */
        wordWrap?: 'normal' | 'break-word' | 'initial' | 'inherit';
    }

    interface LoadingPageDialogProps extends CommonDialogProps {
        /**
        * 加载弹窗的样式：详细视图 | 简略视图。默认为详细视图
        */
        styleType?: "detailed" | "brief";
        /**
         * 详细视图或简略视图的主要信息
         */
        content: string;
        /**
         * 待加载项的数量: 可选参数，若未知可以不传
         * note: 仅用于详细视图
         */
        total?: number;
        /**
         * 是否展示详细视图的加载信息。默认展示加载信息；如不展示加载信息，则也不展示进度条
         * note: 仅用于详细视图
         */
        showLoadingInfo?: boolean;
        /**
         * 是否展示详细视图的进度条。默认展示进度条
         * note: 仅用于详细视图
         */
        showProgressBar?: boolean;
    }



}
