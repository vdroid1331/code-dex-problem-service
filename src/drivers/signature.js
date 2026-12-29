// Types are 'int', 'long', 'double', 'bool', 'char', 'string', 'ListNode',
// 'TreeNode', or [type] for a list. In codedex-shared, a list is 'int[]' instead of ['int'].

const CPP_TYPES = { int: 'int', 'long long': 'long', double: 'double', bool: 'bool', char: 'char', string: 'string', 'ListNode*': 'ListNode', 'TreeNode*': 'TreeNode' };
const JAVA_TYPES = {
    int: 'int', long: 'long', double: 'double', boolean: 'bool', char: 'char', String: 'string', ListNode: 'ListNode', TreeNode: 'TreeNode',
    Integer: 'int', Long: 'long', Double: 'double', Boolean: 'bool', Character: 'char'
};

function cppType(text) {
    text = text.replace(/&/g, '').replace(/\s*\*/g, '*').trim();
    const list = text.match(/^vector<(.*)>$/);
    return list ? [cppType(list[1])] : known(CPP_TYPES, text);
}

function javaType(text) {
    text = text.trim();
    if(text.endsWith('[]')) return [javaType(text.slice(0, -2))];
    const list = text.match(/^List<(.*)>$/);
    return list ? [javaType(list[1])] : known(JAVA_TYPES, text);
}

function known(types, text) {
    if(!Object.hasOwn(types, text)) throw new Error(`Unsupported type ${text}`);
    return types[text];
}

function parse(code, pattern, toType) {
    const methods = [...code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').matchAll(pattern)];
    if(methods.length !== 1) throw new Error('Not a single method');
    const [, returns, name, params] = methods[0];
    return {
        name,
        returns: toType(returns),
        params: params.split(',').map(param => {
            const [, type, paramName] = param.trim().match(/^(.*?)(\w+)$/s);
            return { name: paramName, type: toType(type), source: type.trim() };
        })
    };
}

/** Reads the method out of the C++ and Java stubs, which have to agree. */
function parseSignature(cppStub, javaStub) {
    const cpp = parse(cppStub, /^ {4}([\w<>*: ]+?[ *])(\w+)\(([^)]*)\)\s*\{/gm, cppType);
    const java = parse(javaStub, /^ {4}public ([\w<>[\] ]+?) (\w+)\(([^)]*)\)\s*\{/gm, javaType);
    const types = signature => JSON.stringify([signature.name, signature.returns, signature.params.map(param => param.type)]);
    if(types(cpp) !== types(java)) throw new Error('C++ and Java stubs differ');
    return { ...cpp, javaParams: java.params.map(param => param.source) };
}

const fromTypeName = name => name.endsWith('[]') ? [fromTypeName(name.slice(0, -2))] : name;
const toTypeName = type => Array.isArray(type) ? `${toTypeName(type[0])}[]` : type;

module.exports = { fromTypeName, parseSignature, toTypeName };
