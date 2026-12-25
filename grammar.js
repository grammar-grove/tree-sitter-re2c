/**
 * @file Re2c grammar for tree-sitter
 * @author Alexandre Muller <muller@outlook.com>
 * @author Amaan Qureshi <amaanq12@gmail.com>
 * @license MIT
 */

/* eslint-disable arrow-parens */
/* eslint-disable camelcase */
/* eslint-disable-next-line spaced-comment */
/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const NAME = /[a-zA-Z_][a-zA-Z0-9_]*/;
// A C comment ends at the first `*/`. The body is everything before the run of `*` that closes it: other characters,
// or a run of `*` followed by neither `*` nor `/`.
const COMMENT_BODY = /([^*]|\*+[^*/])*/;
const COMMENT_END = /\*+\//;
// The rest of a line of code. It stops before the `*/` that ends a block.
const CODE_LINE = /([^\n*]|\*+[^*/\n])*/.source;
// `:=` code runs to the end of the line and over every indented line that follows.
const CONTINUATION = `(\\r?\\n([ \\t]*\\r?\\n)*[ \\t]+([^ \\t\\r\\n*]|\\*+[^*/\\n])${CODE_LINE})`;
const LINE_CODE = new RegExp(`[ \\t]*(([^ \\t\\r\\n>*]|\\*+[^*/\\n])${CODE_LINE}${CONTINUATION}*|${CONTINUATION}+)`);

module.exports = grammar({
  name: "re2c",

  word: ($) => $.identifier,

  extras: ($) => [/\s/, $.comment],

  inline: ($) => [
    $._name,
    $._label,
    $._block_name,
    $._field_identifier,
    $._string,
    $._filename,
    $._rule,
    $._directive,
    $._codepoint,
    $._esc_hex,
    $._esc_oct,
    $._clist,
    $._char_cls_expr,
    $._linenum,
  ],

  conflicts: ($) => [
    // Inside a character class, the hyphen-minus `-` may be a
    // literal or a range separator.
    // The parser need to lookahead one more token to see if
    // this conflict.
    // Examples: `[a-]` (literal) and `[a-b]` (range)
    [$.character_class, $.range],
  ],

  supertypes: ($) => [$._atom, $._escape],

  rules: {
    re2c: ($) => repeat(choice($.host_lang, $._block)),

    // Everything up to the next `/*!name` or `%{` block. `/*! text */` is an ordinary (documentation) comment.
    host_lang: ($) => token(/([^/%]|\/[^*]|\/\*[^!]|\/\*![^a-z]|%[^{]|%\{[^\r\nlrumsgcih])+/),

    _block: ($) =>
      choice(
        seq(
          "\/*!",
          choice(
            $.global_block,
            $.local_block,
            $.rules_block,
            $.use_block,
            $.max_block,
            $.maxnmatch_block,
            $.stags_block,
            $.mtags_block,
            $.svars_block,
            $.mvars_block,
            $.types_block,
            $.conditions_block,
            $.getstate_block,
            $.header_on_block,
            $.header_off_block,
            $.include_block,
            $.ignore_block,
          ),
          alias(token(COMMENT_END), "*/"),
        ),
        seq(
          "%{",
          choice(
            alias($._percent_global_block, $.global_block),
            alias($._percent_local_block, $.local_block),
            alias($._percent_rules_block, $.rules_block),
            alias($._percent_use_block, $.use_block),
            alias($._percent_max_block, $.max_block),
            alias($._percent_maxnmatch_block, $.maxnmatch_block),
            alias($._percent_stags_block, $.stags_block),
            alias($._percent_mtags_block, $.mtags_block),
            alias($._percent_svars_block, $.svars_block),
            alias($._percent_mvars_block, $.mvars_block),
            alias($._percent_conditions_block, $.conditions_block),
            alias($._percent_getstate_block, $.getstate_block),
            alias($._percent_header_on_block, $.header_on_block),
            alias($._percent_header_off_block, $.header_off_block),
            alias($._percent_include_block, $.include_block),
            alias($._percent_ignore_block, $.ignore_block),
          ),
          "%}",
        ),
      ),

    global_block: ($) => seq(token.immediate("re2c"), optional($._block_name), optional($.body)),
    local_block: ($) => seq(suffix("local"), optional($._block_name), optional($.body)),
    rules_block: ($) => seq(suffix("rules"), optional($._block_name), optional($.body)),

    // `%{ ... %}` is the same as `/*!re2c ... */`, and the kind of block follows the brace.
    _percent_global_block: ($) => choice(seq($._block_name, optional($.body)), $.body),
    _percent_local_block: ($) => seq(token.immediate("local"), optional($._block_name), optional($.body)),
    _percent_rules_block: ($) => seq(token.immediate("rules"), optional($._block_name), optional($.body)),
    _percent_use_block: ($) => seq(token.immediate("use"), optional($._block_name), optional($.body)),
    _percent_max_block: ($) => seq(token.immediate("max"), optional($._special_block)),
    _percent_maxnmatch_block: ($) => seq(token.immediate("maxnmatch"), optional($._special_block)),
    _percent_stags_block: ($) => seq(token.immediate("stags"), optional($._special_block)),
    _percent_mtags_block: ($) => seq(token.immediate("mtags"), optional($._special_block)),
    _percent_svars_block: ($) => seq(token.immediate("svars"), optional($._special_block)),
    _percent_mvars_block: ($) => seq(token.immediate("mvars"), optional($._special_block)),
    _percent_conditions_block: ($) => seq(token.immediate("conditions"), optional($._special_block)),
    _percent_getstate_block: ($) => seq(token.immediate("getstate"), optional($._special_block)),

    _block_name: ($) => seq(token.immediate(":"), alias(token.immediate(NAME), $.block_name)),

    //
    // Block directives
    // ----------------
    use_block: ($) => seq(suffix("use"), optional($._block_name), optional($.body)),
    max_block: ($) => seq(suffix("max"), optional($._special_block)),
    maxnmatch_block: ($) => seq(suffix("maxnmatch"), optional($._special_block)),
    types_block: ($) => seq(suffix("types"), optional($._special_block)),
    conditions_block: ($) => seq(suffix("conditions"), optional($._special_block)),
    getstate_block: ($) => seq(suffix("getstate"), optional($._special_block)),
    stags_block: ($) => seq(suffix("stags"), optional($._special_block)),
    mtags_block: ($) => seq(suffix("mtags"), optional($._special_block)),
    svars_block: ($) => seq(suffix("svars"), optional($._special_block)),
    mvars_block: ($) => seq(suffix("mvars"), optional($._special_block)),

    _percent_header_on_block: ($) => seq(token.immediate("header"), token.immediate(":"), token.immediate("on")),
    _percent_header_off_block: ($) => seq(token.immediate("header"), token.immediate(":"), token.immediate("off")),
    _percent_include_block: ($) => seq(token.immediate("include"), $._filename),
    _percent_ignore_block: ($) => token.immediate(/ignore([^%]|%+[^%}])*/),

    // The blocks that expand to generated code take a list of block names and a format for it.
    _special_block: ($) => choice(seq($.block_list, repeat($._tag_directive)), repeat1($._tag_directive)),

    include_block: ($) => seq(suffix("include"), $._filename),

    header_on_block: ($) => seq(suffix(suffix("header"), "on", true)),
    header_off_block: ($) => seq(suffix(suffix("header"), "off", true)),

    // NOTE: Single token
    ignore_block: ($) => token(seq(suffix("ignore"), COMMENT_BODY)),

    block_list: ($) => repeat1($._block_name),

    // LINT. Shall be dstring
    _filename: ($) => field("filename", $._string),

    // LINT: Shall be dstring
    _tag_directive: ($) => choice($.format_directive, $.separator_directive),

    format_directive: ($) => seq("format", "=", field("format", $._string), ";"),

    separator_directive: ($) => seq("separator", "=", field("separator", $._string), ";"),

    //
    // Statements
    // ==========
    body: ($) => repeat1(choice($.named_definition, $.configuration, $._rule, $._directive, $.linedir)),

    //
    // Named definition
    // ================
    // LINT: Cannot be recursive
    // LINT: Redefinition is an error
    named_definition: ($) => seq(field("name", $._name), "=", field("value", $.regex), ";"),

    _name: ($) => alias($.identifier, $.name),

    //
    // Configuration
    // =============
    // Loads of oportunity to LINT.
    configuration: ($) =>
      seq(
        "re2c",
        token.immediate(":"),
        choice(
          $.set_flags,
          $.define,
          $.set_cond,
          $.set_label,
          $.set_variable,
          $.set_yych,
          $.set_state,
          $.set_yybm,
          $.set_cgoto,
          $.set_api,
          $.set_tags,
          $.set_indent,
          $.set_yyfill,
          $.set_eof,
          $.set_sentinel,
          $.set_condprefix,
          $.set_condenumprefix,
          $.set_labelprefix,
          $.set_startlabel,
          $.set_posixcaptures,
          $.set_header,
          $.set_option,
        ),
        ";",
      ),

    _option_name: ($) =>
      seq(
        token.immediate(":"),
        field("option", alias(token.immediate(/[a-zA-Z0-9_:-]+/), $.option_name)),
        optional(
          seq(
            choice(token.immediate(":"), token.immediate("@")),
            field("field", alias(token.immediate(/[a-zA-Z0-9_:-]+/), $.option_name)),
          ),
        ),
      ),

    set_flags: ($) => seq(token.immediate("flags"), optional($._option_name), "=", optional($._conf_value)),
    define: ($) => seq(token.immediate("define"), optional($._option_name), "=", optional($._conf_value)),
    set_cond: ($) => seq(token.immediate("cond"), optional($._option_name), "=", optional($._conf_value)),
    set_label: ($) => seq(token.immediate("label"), optional($._option_name), "=", optional($._conf_value)),
    set_variable: ($) => seq(token.immediate("variable"), optional($._option_name), "=", optional($._conf_value)),
    set_yych: ($) => seq(token.immediate("yych"), optional($._option_name), "=", optional($._conf_value)),
    set_state: ($) => seq(token.immediate("state"), optional($._option_name), "=", optional($._conf_value)),
    set_yybm: ($) => seq(token.immediate("yybm"), optional($._option_name), "=", optional($._conf_value)),
    set_cgoto: ($) => seq(token.immediate("cgoto"), optional($._option_name), "=", optional($._conf_value)),
    set_api: ($) => seq(token.immediate("api"), optional($._option_name), "=", optional($._conf_value)),
    set_tags: ($) => seq(token.immediate("tags"), optional($._option_name), "=", optional($._conf_value)),
    set_indent: ($) => seq(token.immediate("indent"), optional($._option_name), "=", optional($._conf_value)),
    set_yyfill: ($) => seq(token.immediate("yyfill"), optional($._option_name), "=", optional($._conf_value)),
    // configurations without options
    set_eof: ($) => seq(token.immediate("eof"), optional($._option_name), "=", optional($._conf_value)),
    set_sentinel: ($) => seq(token.immediate("sentinel"), optional($._option_name), "=", optional($._conf_value)),
    set_condprefix: ($) => seq(token.immediate("condprefix"), optional($._option_name), "=", optional($._conf_value)),
    set_condenumprefix: ($) =>
      seq(token.immediate("condenumprefix"), optional($._option_name), "=", optional($._conf_value)),
    set_labelprefix: ($) => seq(token.immediate("labelprefix"), optional($._option_name), "=", optional($._conf_value)),
    set_startlabel: ($) => seq(token.immediate("startlabel"), optional($._option_name), "=", optional($._conf_value)),
    set_posixcaptures: ($) =>
      seq(token.immediate("posix-captures"), optional($._option_name), "=", optional($._conf_value)),
    set_header: ($) => seq(token.immediate("header"), optional($._option_name), "=", optional($._conf_value)),

    // Every other configuration, such as `re2c:encoding:utf8` or `re2c:computed-gotos`.
    set_option: ($) =>
      seq(
        field("option", alias(token.immediate(/[a-zA-Z][a-zA-Z0-9_-]*/), $.option_name)),
        optional($._option_name),
        "=",
        optional($._conf_value),
      ),

    _conf_value: ($) =>
      field(
        "value",
        choice(
          $.encoding_policy,
          $.input_conf,
          $.empty_class_conf,
          $.api_style,
          // Adjacent strings are joined.
          repeat1($._string),
          $.number,
          seq(
            choice($._name, $.field_expression),
            optional(alias(token.immediate(prec(-1, /[^\s;'"][^\s;]*/)), $.code)),
          ),
          // Any other code, up to a space or `;`.
          alias(token(prec(-2, /[^\s;'"a-zA-Z_\/][^\s;]*|\{[^{}]*\}|\[("([^"\\\n]|\\.)*"|[^\]"\n])*\]/)), $.code),
        ),
      ),

    // only sypport very simple (yet the most common)
    // field expressions
    field_expression: ($) =>
      prec.left(
        seq(
          field("argument", choice($.identifier, $.field_expression)),
          field("operator", choice(".", "->")),
          field("field", $._field_identifier),
        ),
      ),

    _field_identifier: ($) => alias($.identifier, $.field_identifier),

    //
    // Configuration constants
    // -----------------------
    encoding_policy: ($) => choice("ignore", "substitute", "fail"),

    input_conf: ($) => choice("default", "custom"),

    empty_class_conf: ($) => choice("match-empty", "match-none", "error"),

    api_style: ($) => choice("functions", "free-form"),

    //
    // Rule
    // ====
    _rule: ($) => choice($.ordinary_rule, $.conditional_rule),

    ordinary_rule: ($) => choice(seq($.pattern, $.action)),

    conditional_rule: ($) =>
      choice(
        seq($.condition, $.pattern, $.action),
        seq($.condition, $.pattern, $.shortcut, $.action),
        seq($.condition, $.pattern, $.shortcut),
        // LINT: Special cases:
        seq($.condition, $.action),
        seq($.condition, $.shortcut, $.action),
        seq($.condition, $.shortcut),
      ),

    shortcut: ($) => choice(seq("=>", field("condition", $._label)), seq(":=>", field("condition", $._label))),

    _label: ($) => alias($.identifier, $.label),

    condition: ($) => choice(seq("<", optional($._clist), ">"), seq("<", "!", optional($._clist), ">")),

    _clist: ($) => choice(seq(repeat(seq($._label, ",")), $._label), seq(alias("*", $.any))),

    pattern: ($) =>
      choice($.regex, alias("*", $.default), alias(choice("!entry", "!pre_rule", "!post_rule"), $.special_rule)),

    action: ($) =>
      choice(
        seq("{", optional(alias($.code_block, $.host_lang)), "}"),
        seq(":=", optional(alias(token.immediate(LINE_CODE), $.host_lang))),
      ),

    code_block: ($) => repeat1($._code_in_braces),

    _code_in_braces: ($) =>
      choice(
        // comments are consumed by (comment) in this parser
        // so, there is no need to deal with them here
        /"([^"\\\n]|\\.)*"/,
        /'([^'\\\n]|\\.)*'/,
        /[^{}"'`\/]+/,
        // A division, which must lose to the start of a comment.
        token(prec(-2, "/")),
        // Go raw strings and JavaScript templates.
        /`[^`]*`/,
        /\\[^{}"'\/]/,
        seq("{", repeat($._code_in_braces), "}"),
        // Rust lifetimes
        /'\w+/,
        // A prime that opens no literal, as in the OCaml and Haskell name `x'`.
        token(prec(-3, "'")),
      ),

    //
    // Directives
    // ==========
    _directive: ($) => choice($.use, $.include),

    use: ($) => seq("!use", $._block_name, ";"),

    include: ($) => seq("!include", $._filename, ";"),

    //
    // Regular expressions
    // ===================
    regex: ($) => choice($.lookahead, $._pattern_expr),

    // The `/` must lose to the start of a comment.
    lookahead: ($) =>
      seq(
        field("expr", $._pattern_expr),
        field("operator", alias(token(prec(-2, "/")), "/")),
        field("lookahead", $._pattern_expr),
      ),

    _pattern_expr: ($) => choice($.alternation, $._alt_expr),

    // alternation as a list
    alternation: ($) => seq(repeat1(seq($._branch, field("operator", "|"))), $._branch),

    _branch: ($) => field("branch", choice($._alt_expr)),

    _alt_expr: ($) => choice($.difference, $._dif_expr),

    difference: ($) => prec.left(seq(field("left", $._alt_expr), field("operator", "\\"), field("right", $._alt_expr))),

    _dif_expr: ($) => choice($.concat, $._cat_expr),

    // %right as posix regex
    concat: ($) => seq($._cat_expr, repeat1($._cat_expr)),

    _cat_expr: ($) => choice($.repetition, $._atom),

    repetition: ($) => seq(choice($._atom, $.repetition), choice($.limits, $.close)),

    close: ($) => choice("*", "+", "?"),

    limits: ($) =>
      choice(
        seq(token.immediate("{"), $._mininum, token.immediate(","), $._maximum, token.immediate("}")),
        seq(token.immediate("{"), $._mininum, token.immediate(","), token.immediate("}")),
        seq(token.immediate("{"), $._exactly, token.immediate("}")),
      ),

    // LINT shall be positive
    _mininum: ($) => field("minimum", alias(token.immediate(/[0-9]+/), $.number)),
    _maximum: ($) => field("maximum", alias(token.immediate(/[0-9]+/), $.number)),
    _exactly: ($) => field("exactly", alias(token.immediate(/[0-9]+/), $.number)),

    _atom: ($) =>
      choice(
        $.parenthesized, // not capture group
        $._string,
        $.character_class,
        $.wildcard,
        $._name,
        $.stag,
        $.mtag,
        // `$` matches the end of input.
        alias("$", $.end_of_input),
      ),

    // `(!x)` does not capture.
    parenthesized: ($) => seq(choice("(", "(!"), $._pattern_expr, ")"),

    //
    // Character class
    // ---------------
    character_class: ($) =>
      seq("[", optional(token.immediate(prec(4, "^"))), repeat($._char_cls_expr), token.immediate("]")),

    _char_cls_expr: ($) => choice($.range, $._codepoint),

    range: ($) => seq(field("from", $._codepoint), alias(token.immediate(/-/), "-"), field("to", $._codepoint)),

    wildcard: ($) => alias(".", "."), // WHY?

    //
    // Literals
    // ========
    _codepoint: ($) => choice($.literal, $._escape),

    literal: ($) =>
      choice(
        // Above whitespace and comments, which are not skipped inside a class. `]` and `\` are not literals.
        token.immediate(prec(3, /[^\\\]\n\-]/)),
        token.immediate(prec(3, /\x00/)),
        token.immediate(/-/), // create conflict
      ),

    //
    // String
    // ------
    dstring: ($) => /"([^\n\\"]|\\.)*"?/,
    sstring: ($) => /'([^\n\\']|\\.)*'?/,

    _string: ($) =>
      choice(
        $.dstring, // case sensitive
        $.sstring, // case insensitive
      ),

    //
    // Escape sequence
    // ---------------
    _escape: ($) => choice($.quote, $.ctrl_code, $.code_unit),

    // Any other escaped character stands for itself.
    quote: ($) => token(seq("\\", /[^abfnrtvxXuU0-7\n]/)),

    ctrl_code: ($) => token(seq("\\", choice("a", "b", "f", "n", "r", "t", "v"))),

    code_unit: ($) => choice($._esc_hex, $._esc_oct),

    _esc_hex: ($) =>
      choice(
        token(seq("\\", "x", /[0-9a-fA-F]{2}/)),
        token(seq("\\", "u", /[0-9a-fA-F]{4}/)),
        token(seq("\\", "X", /[0-9a-fA-F]{4}/)),
        token(seq("\\", "U", /[0-9a-fA-F]{8}/)),
        // Next rules are used to improve error recovery.
        // tree-sitter-cli emits "MISSING hex_digit" on incomplete code
        seq(token(seq("\\", "x", /[0-9a-fA-F]{0,1}/)), $.hex_digit),
        seq(token(seq("\\", "u", /[0-9a-fA-F]{0,3}/)), $.hex_digit),
        seq(token(seq("\\", "X", /[0-9a-fA-F]{0,3}/)), $.hex_digit),
        seq(token(seq("\\", "U", /[0-9a-fA-F]{0,7}/)), $.hex_digit),
      ),

    _esc_oct: ($) =>
      choice(
        token(seq("\\", /[0-3][0-7]{2}/)),
        // Improve error recovery. See note in _esc_hex
        seq(token(seq("\\", /[0-3][0-7]{0,1}/)), $.oct_digit),
      ),

    // Should only be used in used on error recovery.
    // See note in _esc_hex
    hex_digit: ($) => token.immediate(/[0-9a-fA-F]/),
    oct_digit: ($) => token.immediate(/[0-7]/),

    stag: ($) => seq("@", token.immediate(NAME)),
    mtag: ($) => seq("#", token.immediate(NAME)),

    identifier: ($) => /[a-zA-Z_][a-zA-Z0-9_]*/,

    //
    // Numbers
    // =======
    number: ($) => choice("0", seq("-", token.immediate(/[1-9][0-9]*/)), /[1-9][0-9]*/),

    //
    // Comments
    // ========
    // A line comment runs to the end of the line, and a backslash-newline continues it.
    comment: ($) =>
      choice(
        token(prec(2, seq("//", /(\\\r?\n|[^\n])*/))),
        // The terminator is optional so that an unclosed comment is consumed once instead of being rescanned from every
        // later `/*`. It still leaves its block without a closing `*/`, which is a parse error.
        token(prec(-1, seq("/*", COMMENT_BODY, optional(COMMENT_END)))),
      ),

    linedir: ($) =>
      seq(
        token(prec(2, seq("#", /[ \t]*/, "line"))),
        choice(seq($._linenum, optional($._filename)), seq($._filename, optional($._linenum))),
        /\r?\n/,
      ),

    // LINT: shall be positive
    _linenum: ($) => field("linenum", $.number),
  },
});

// Helper function

// add suffix to string a after the ':' delimiter
// default suffix is re2c
function suffix(string, suffix = "re2c", nested = false) {
  return seq(nested ? string : token.immediate(string), token.immediate(":"), token.immediate(suffix));
}
