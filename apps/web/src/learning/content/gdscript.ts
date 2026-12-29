import type {LanguageFn} from 'highlight.js';

/** Colors for the GDScript of the Godot lessons: highlight.js has no grammar for it. */
export const gdscript: LanguageFn = hljs => ({
    name: 'GDScript',
    aliases: ['gd'],
    keywords: {
        keyword:
            'and as assert await break class class_name const continue elif else enum extends for func if in is match not or pass preload return signal static super var void when while',
        literal: 'true false null self PI TAU INF',
        built_in: 'print push_error push_warning load clamp lerp abs min max round randi_range randf_range str int float bool Input',
        type: 'Node Node2D Label Button LineEdit ColorRect CharacterBody2D StaticBody2D CollisionShape2D RectangleShape2D PackedScene InputEvent Vector2 String Array Dictionary',
    },
    contains: [
        hljs.HASH_COMMENT_MODE,
        hljs.QUOTE_STRING_MODE,
        hljs.APOS_STRING_MODE,
        hljs.C_NUMBER_MODE,
        {scope: 'meta', begin: /@\w+/},
        {scope: 'symbol', begin: /\$[\w/]+/},
        {
            begin: [/\bfunc/, /\s+/, /\w+/],
            beginScope: {1: 'keyword', 3: 'title.function'},
        },
    ],
});
