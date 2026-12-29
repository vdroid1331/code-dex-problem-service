const { lines, PLACEHOLDER, uses } = require('./common');

// Lists are pointers here, with their sizes in further parameters, as on LeetCode:
//   int[]    int* nums, int numsSize
//   int[][]  int** grid, int gridSize, int* gridColSize
// A solution that returns a list writes its size to *returnSize, and those of inner lists to
// *returnColumnSizes.
const TYPES = { long: 'long long', string: 'char*', ListNode: 'struct ListNode*', TreeNode: 'struct TreeNode*' };
const typeOf = type => Array.isArray(type) ? `${typeOf(type[0])}*` : TYPES[type] ?? type;

const depthOf = type => Array.isArray(type) ? 1 + depthOf(type[0]) : 0;
const itemOf = type => Array.isArray(type) ? itemOf(type[0]) : type;

/** Of these, all items of a list are on one line. */
const PARSE = { int: 'atoi(text)', long: 'atoll(text)', double: 'atof(text)', bool: 'strcmp(text, "true") == 0', char: 'text[0]' };

const WRITE = {
    int: 'printf("%d", value);',
    long: 'printf("%lld", value);',
    double: 'printf("%.15g", value);',
    bool: 'printf(value ? "true" : "false");',
    char: 'char text[] = {value, 0};\n    driver_write_text(text);',
    string: 'driver_write_text(value ? value : "");',
    ListNode: `putchar('[');
    for (struct ListNode* node = value; node; node = node->next) printf(node->next ? "%d," : "%d", node->val);
    putchar(']');`,
    // Every node adds at most two more, and the last ones that are missing aren't written
    TreeNode: `int count = value ? 1 : 0, room = 1024, last = count;
    struct TreeNode** nodes = malloc(room * sizeof(*nodes));
    nodes[0] = value;
    for (int i = 0; i < count; i++) {
        if (!nodes[i]) continue;
        last = i + 1;
        if (count + 2 > room) nodes = realloc(nodes, (room *= 2) * sizeof(*nodes));
        nodes[count++] = nodes[i]->left;
        nodes[count++] = nodes[i]->right;
    }
    putchar('[');
    for (int i = 0; i < last; i++) {
        if (i) putchar(',');
        if (nodes[i]) printf("%d", nodes[i]->val);
        else printf("null");
    }
    putchar(']');`
};

const READ_NODE = {
    ListNode: `static struct ListNode* driver_read_ListNode(void) {
    int size;
    int* values = driver_read_int_list(&size);
    struct ListNode* head = NULL;
    for (int i = size - 1; i >= 0; i--) {
        struct ListNode* node = malloc(sizeof(*node));
        node->val = values[i];
        node->next = head;
        head = node;
    }
    return head;
}`,
    TreeNode: `static struct TreeNode* driver_next_node(char** rest) {
    char* text = driver_item(rest);
    if (!*text || strcmp(text, "null") == 0) return NULL;
    struct TreeNode* node = calloc(1, sizeof(*node));
    node->val = atoi(text);
    return node;
}

static struct TreeNode* driver_read_TreeNode(void) {
    int size = atoi(driver_line());
    char* rest = driver_line();
    struct TreeNode** nodes = malloc((size + 1) * sizeof(*nodes));
    int count = 0;
    nodes[0] = driver_next_node(&rest);
    if (nodes[0]) count = 1;
    for (int i = 0; i < count; i++) {
        if ((nodes[i]->left = driver_next_node(&rest))) nodes[count++] = nodes[i]->left;
        if ((nodes[i]->right = driver_next_node(&rest))) nodes[count++] = nodes[i]->right;
    }
    return nodes[0];
}`
};

/** The functions that read this kind of value, on its own and in lists. */
function readers(item, depth) {
    const type = typeOf(item);
    const single = item === 'string' ? 'static char* driver_read_string(void) { return driver_line(); }'
        : READ_NODE[item] ?? `static ${type} driver_parse_${item}(const char* text) { return ${PARSE[item]}; }
static ${type} driver_read_${item}(void) { return driver_parse_${item}(driver_line()); }`;
    const list = `static ${type}* driver_read_${item}_list(int* size) {
    int count = *size = atoi(driver_line());
    ${type}* items = malloc((count + 1) * sizeof(*items));${PARSE[item] ? `
    char* rest = driver_line();
    for (int i = 0; i < count; i++) items[i] = driver_parse_${item}(driver_item(&rest));` : `
    for (int i = 0; i < count; i++) items[i] = driver_read_${item}();`}
    return items;
}`;
    const lists = `static ${type}** driver_read_${item}_lists(int* size, int** sizes) {
    int count = *size = atoi(driver_line());
    ${type}** items = malloc((count + 1) * sizeof(*items));
    *sizes = malloc((count + 1) * sizeof(int));
    for (int i = 0; i < count; i++) items[i] = driver_read_${item}_list(&(*sizes)[i]);
    return items;
}`;
    return lines(single, depth > 0 && list, depth > 1 && lists);
}

/** The functions that print this kind of answer. */
function writers(item, depth) {
    const type = typeOf(item);
    return lines(
        ['char', 'string'].includes(item) && `static void driver_write_text(const char* text) {
    putchar('"');
    for (; *text; text++) {
        if (*text == '"' || *text == '\\\\') putchar('\\\\');
        putchar(*text);
    }
    putchar('"');
}`,
        `static void driver_write_${item}(${type} value) {\n    ${WRITE[item]}\n}`,
        depth > 0 && `static void driver_write_${item}_list(${type}* items, int size) {
    putchar('[');
    for (int i = 0; i < size; i++) {
        if (i) putchar(',');
        driver_write_${item}(items[i]);
    }
    putchar(']');
}`,
        depth > 1 && `static void driver_write_${item}_lists(${type}** items, int size, int* sizes) {
    putchar('[');
    for (int i = 0; i < size; i++) {
        if (i) putchar(',');
        driver_write_${item}_list(items[i], sizes[i]);
    }
    putchar(']');
}`
    );
}

const ORDER = {
    int: '(*(const int*)a > *(const int*)b) - (*(const int*)a < *(const int*)b)',
    long: '(*(const long long*)a > *(const long long*)b) - (*(const long long*)a < *(const long long*)b)',
    string: 'strcmp(*(char* const*)a, *(char* const*)b)'
};

function driver(signature, sortOutput) {
    const list = uses(signature, 'ListNode');
    const tree = uses(signature, 'TreeNode');
    const { name, params, returns } = signature;

    const deepest = new Map();
    if(params.some(({ type }) => itemOf(type) === 'ListNode')) deepest.set('int', 1); // which are read as one
    for(const { type } of params) deepest.set(itemOf(type), Math.max(depthOf(type), deepest.get(itemOf(type)) ?? 0));

    const result = itemOf(returns);
    const depth = depthOf(returns);
    const suffix = ['', '_list', '_lists'];
    const sizesOf = (i, type) => ['', `, size${i}`, `, size${i}, sizes${i}`][depthOf(type)];
    const read = ({ type }, i) => {
        const sizes = ['', `    int size${i};\n`, `    int size${i};\n    int* sizes${i};\n`][depthOf(type)];
        const into = ['', `&size${i}`, `&size${i}, &sizes${i}`][depthOf(type)];
        return `${sizes}    ${typeOf(type)} arg${i} = driver_read_${itemOf(type)}${suffix[depthOf(type)]}(${into});`;
    };
    const args = params.map(({ type }, i) => `arg${i}${sizesOf(i, type)}`).join(', ');
    return {
        startSnippet: lines(
            '#include <ctype.h>\n#include <limits.h>\n#include <math.h>\n#include <stdbool.h>\n#include <stdint.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>',
            list && `
struct ListNode {
    int val;
    struct ListNode *next;
};`,
            tree && `
struct TreeNode {
    int val;
    struct TreeNode *left;
    struct TreeNode *right;
};`
        ),
        endSnippet: lines(
            `static char* driver_line(void) {
    char* text = NULL;
    size_t room = 0;
    ssize_t length = getline(&text, &room, stdin);
    if (length < 0) return calloc(1, 1);
    while (length > 0 && (text[length - 1] == '\\n' || text[length - 1] == '\\r')) text[--length] = 0;
    return text;
}

static char* driver_item(char** rest) {
    char* start = *rest + strspn(*rest, " ");
    char* end = start + strcspn(start, " ");
    *rest = *end ? end + 1 : end;
    *end = 0;
    return start;
}
`,
            ...[...deepest].map(([item, depth]) => readers(item, depth)),
            !(result === 'string' && depth === 0) && !(result === 'char' && depth === 0) && writers(result, depth),
            sortOutput && `static int driver_compare(const void* a, const void* b) {\n    return ${ORDER[result]};\n}`,
            '\nint main(void) {',
            ...params.map(read),
            depth > 0 && '    int returnSize = 0;',
            depth > 1 && '    int* returnColumnSizes = NULL;',
            `    ${typeOf(returns)} answer = ${name}(${args}${['', ', &returnSize', ', &returnSize, &returnColumnSizes'][depth]});`,
            sortOutput && '    qsort(answer, returnSize, sizeof(*answer), driver_compare);  // any order is accepted',
            depth > 0 ? `    driver_write_${result}${suffix[depth]}(answer, returnSize${depth > 1 ? ', returnColumnSizes' : ''});`
                : result === 'string' ? '    if (answer) printf("%s", answer);'
                    : result === 'char' ? '    putchar(answer);'
                        : `    driver_write_${result}(answer);`,
            `    putchar('\\n');
    return 0;
}`
        )
    };
}

function stub({ name, params, returns }) {
    const list = params.flatMap(({ name, type }) => [
        `${typeOf(type)} ${name}`,
        ...(depthOf(type) > 0 ? [`int ${name}Size`] : []),
        ...(depthOf(type) > 1 ? [`int* ${name}ColSize`] : [])
    ]);
    const depth = depthOf(returns);
    if(depth > 0) list.push('int* returnSize');
    if(depth > 1) list.push('int** returnColumnSizes');
    return lines(
        depth > 0 && `// Return an array from malloc, and write its size to *returnSize.${depth > 1 ? '\n// Write the sizes of the arrays in it to an array from malloc, as *returnColumnSizes.' : ''}`,
        `${typeOf(returns)} ${name}(${list.join(', ')}) {\n    ${PLACEHOLDER}\n}`
    );
}

module.exports = { driver, stub };
