// Host globals and the shared data model. No @types/node is added to the
// offline toolchain, so the few host bindings the library reads are declared
// here, beside the types every module shares.

// ---- host bindings -------------------------------------------------------

declare const console: {
    log(...data: unknown[]): void;
    error(...data: unknown[]): void;
    warn(...data: unknown[]): void;
};
declare const process: {
    env: { [key: string]: string | undefined };
    hrtime: { bigint(): bigint };
    nextTick(fn: () => void): void;
};
interface BufferLike extends Uint8Array {
    toString(encoding?: string): string;
}
declare const Buffer: {
    from: {
        (data: string, encoding?: string): BufferLike;
        new (data: string, encoding?: string): BufferLike;
    };
    isBuffer(value: unknown): boolean;
};
declare const setTimeout: (fn: () => void, ms?: number) => unknown;
declare const clearTimeout: (handle: unknown) => void;
declare const setInterval: (fn: () => void, ms?: number) => unknown;
declare const clearInterval: (handle: unknown) => void;
declare const Symbol: { for(key: string): symbol; iterator: symbol } & ((key?: string) => symbol);
declare const URL: { new (input: string, base?: string): { href: string } };
declare function require(id: string): unknown;
declare type RegExpMatchArray = RegExpExecArray;
interface RegExpConstructor {
    new (pattern: string | RegExp, flags?: string): RegExp;
    (pattern: string | RegExp, flags?: string): RegExp;
}
interface String {
    localeCompare(that: string, locales?: string, options?: { sensitivity?: string }): number;
}
declare const window:
    | { btoa(data: string): string; atob(data: string): string; [key: string]: unknown }
    | undefined;
declare const global: { Buffer: typeof Buffer; [key: string]: unknown };
declare function isFinite(value: unknown): boolean;

// ---- JSONata's data model ------------------------------------------------

/**
 * A JSONata value: JSON data, plus the functions and sequences the evaluator
 * produces. `undefined` is a first-class value (an expression that matched
 * nothing), distinct from `null`.
 */
type AstValue = JsonataValue | RegExp;
type AstPair = [AstNode, AstNode];
type AstChildren = AstNode | AstNode[] | AstPair[] | SortTerm[];

type JsonataValue =
    | undefined
    | null
    | boolean
    | number
    | string
    | JsonataFunction
    | JsonataSequence
    | JsonataObject;

interface JsonataObject {
    [key: string]: JsonataValue;
}

/** An array that may carry JSONata's sequence flags. */
interface JsonataSequence extends Array<JsonataValue> {
    sequence?: boolean;
    keepSingleton?: boolean;
    outerWrapper?: boolean;
    tupleStream?: boolean;
    cons?: boolean;
    empty?: boolean;
}

/** A JSONata function value: a native builtin or a lambda. */
type JsonataFunction = JsonataBuiltin | JsonataLambda | JsonataClosure;

interface JsonataBuiltin {
    _jsonata_function: true;
    implementation: FunctionImplementation;
    signature?: Signature;
    arity?: number;
    name?: string;
    type?: string;
    apply?(thisArg: FunctionFocus, args: unknown[]): JsonataValue | Promise<JsonataValue>;
}

interface JsonataLambda {
    _jsonata_lambda: true;
    thunk?: boolean;
    body: AstNode;
    arguments: AstNode[];
    environment: Environment;
    signature?: Signature;
    arity?: number;
    type?: "lambda" | "partial";
    input?: JsonataValue;
    position?: number;
    token?: string;
    thunk?: boolean;
    apply?(thisArg: FunctionFocus, args: unknown[]): JsonataValue | Promise<JsonataValue>;
}

/** A lambda applied to some of its arguments. */
interface JsonataClosure extends JsonataLambda {
    type: "partial";
    input: JsonataValue;
    position?: number;
    token?: string;
    thunk?: boolean;
    apply?(thisArg: FunctionFocus, args: unknown[]): JsonataValue | Promise<JsonataValue>;
}

type FunctionImplementation = (...args: JsonataValue[]) => JsonataValue | Promise<JsonataValue>;

/**
 * One lexical frame of the evaluator's environment. `base` is the frame's own
 * chain root, which also carries the sequence helpers.
 */
interface Environment {
    bind(name: string | symbol, value: JsonataValue): void;
    lookup(name: string | symbol): JsonataValue;
    base: Environment;
    timestamp?: Date | null;
    async?: boolean;
    isParallelCall?: boolean;
    global?: GlobalEnvironment;
    parent?: Environment;
    createSequence(...values: JsonataValue[]): JsonataSequence;
    isSequence(value: JsonataValue): boolean;
    depth?: number;
    guardrails?(): void;
    options?: JsonataOptions;
    RegexEngine?: RegExpConstructor;
    push?(frame: Environment): void;
}

interface JsonataOptions {
    recover?: boolean;
    RegexEngine?: RegExpConstructor;
    sequence?: number;
    stack?: number;
    [key: string]: unknown;
}

interface FunctionFocus {
    environment?: Environment;
    options?: JsonataObject;
    input?: JsonataValue;
    createSequence?: Environment['createSequence'];
}

interface GlobalEnvironment {
    ancestry: (number | null)[];
    [key: string]: unknown;
}

/** A parsed expression node. The fields a node carries depend on its `type`. */
interface AncestryEntry {
    slot: Slot;
}

interface SortTerm {
    descending: boolean;
    expression: AstNode;
}

interface Slot {
    label: string;
    level: number;
    index: number;
}

interface AstNode {
    type: string;
    value?: AstValue;
    position?: number;
    id?: string;
    lbp?: number;
    ancestor?: Slot;
    arguments?: AstNode[];
    body?: AstNode;
    condition?: AstNode;
    consarray?: boolean;
    delete?: AstNode;
    else?: AstNode;
    errors?: JsonataError[];
    remaining?: Token[];
    error?: JsonataError;
    expression?: AstNode;
    expressions?: AstNode[];
    focus?: number;
    group?: { lhs: AstPair[]; position?: number };
    index?: number;
    keepArray?: boolean;
    keepSingletonArray?: boolean;
    lhs?: AstChildren;
    name?: string;
    pattern?: AstNode;
    predicate?: AstNode[];
    expr?: AstNode;
    procedure?: AstNode;
    rhs?: AstChildren;
    seekingParent?: Slot[];
    signature?: Signature;
    slot?: Slot;
    ancestor?: Slot;
    stages?: AstNode[];
    steps?: AstNode[];
    terms?: AstNode[] | SortTerm[];
    then?: AstNode;
    thunk?: boolean;
    tuple?: boolean;
    update?: AstNode;
}

/** A raised JSONata error: the code and message consumers see, plus internals. */
interface JsonataError {
    code: string;
    message?: string;
    position?: number;
    token?: AstValue;
    value?: JsonataValue;
    stack?: string;
    index?: number;
    error?: JsonataError;
    remaining?: Token[];
    type?: string;
    apply?(thisArg: FunctionFocus, args: unknown[]): JsonataValue | Promise<JsonataValue>;
}

/** A parsed function signature: its text and the argument validator it yields. */
interface Signature {
    definition: string;
    validate(args: JsonataValue[], context: JsonataValue): JsonataValue[];
}
