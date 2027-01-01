// What users start with in Kotlin, and the code around it. Only problems about classes have this language.
// The formats of the input and the calls are the same as in scripts/leetcode/classics/adapters.js.
const { parseMethod } = require('../leetcode/classics/adapters');

const TYPES = { int: 'Int', long: 'Long', double: 'Double', bool: 'Boolean', char: 'Char', string: 'String' };
const typeOf = type => Array.isArray(type) ? `List<${typeOf(type[0])}>` : TYPES[type];

/** How a word of a call becomes an argument. */
const PARSE = { int: '.toInt()', long: '.toLong()', double: '.toDouble()', bool: '.toBoolean()', char: '.single()', string: '' };
const fromWord = (type, word) => Array.isArray(type)
    ? `${word}.trim('[', ']').split(",").filter { it.isNotEmpty() }${type[0] === 'string' ? '' : `.map { it${PARSE[type[0]]} }`}`
    : word + PARSE[type];

/** Arguments of the constructor: lists of numbers are in one line, and lists of texts have one for each. */
const fromLines = type => !Array.isArray(type) ? `judgeLine()${PARSE[type]}`
    : type[0] === 'string' ? 'List(judgeLine().toInt()) { judgeLine() }' : `judgeNumbers().map { it${PARSE[type[0]]} }`;

const listOf = params => params.map(({ name, type }) => `${name}: ${typeOf(type)}`).join(', ');

const START = 'import java.util.*\nimport kotlin.collections.ArrayDeque\nimport kotlin.math.*';
const GLUE = `private val judgeIn = System.\`in\`.bufferedReader()
private fun judgeLine(): String = judgeIn.readLine().orEmpty().trim()
private fun judgeNumbers(): List<String> = judgeLine().let { judgeLine().split(" ").filter { it.isNotEmpty() } }

private fun judgeShow(value: Any): String = when (value) {
    is Unit -> "null"
    is String, is Char -> "\\"$value\\""
    is List<*> -> value.joinToString(",", "[", "]") { judgeShow(it!!) }
    else -> value.toString()
}`;

function toKotlin({ className, init, calls }) {
    const { params: made } = parseMethod(`init(${init}) void`);
    const methods = calls.map(parseMethod);
    const returns = m => m.returns === 'void' ? '' : `: ${typeOf(m.returns)}`;
    return {
        language: 'KOTLIN',
        startSnippet: START,
        userSnippet: `class ${className}(${listOf(made)}) {\n    // Write your code here\n${methods.map(m => `\n    fun ${m.name}(${listOf(m.params)})${returns(m)} {\n        \n    }\n`).join('')}}`,
        endSnippet: `${GLUE}

fun main() {
    val target = ${className}(${made.map(({ type }) => fromLines(type)).join(', ')})
    val results = List(judgeLine().toInt()) {
        val words = judgeLine().split(" ")
        when (words[0]) {
${methods.map(m => `            "${m.name}" -> judgeShow(target.${m.name}(${m.params.map(({ type }, i) => fromWord(type, `words[${i + 1}]`)).join(', ')}))`).join('\n')}
            else -> error("unknown call")
        }
    }
    println(results.joinToString(",", "[", "]"))
}`
    };
}

/** Gives every method something simple to return, which shows that the code around a class compiles and can read everything. */
function simpleKotlin(source, answers) {
    const literal = value => Array.isArray(value) ? `listOf(${value.map(literal).join(', ')})` : JSON.stringify(value);
    const methods = source.calls.map(parseMethod).filter(({ returns }) => returns !== 'void');
    return methods.reduce((code, m) => code.replace(new RegExp(`(fun ${m.name}\\(.*\\n) +\\n`), (_, start) => `${start}        return ${literal(answers[m.name])}\n`), toKotlin(source).userSnippet);
}

module.exports = { simpleKotlin, toKotlin };
