; The host code of a `.re` file is taken to be C. `injection.parent` would re-parse it as re2c without end where there
; is no parent language.
((host_lang) @injection.content
  (#set! injection.language "c")
  (#set! injection.combined))

((define
   option: (option_name) @_yy
   value: (dstring) @injection.content)
  (#any-of? @_yy "YYPEEK" "YYSKIP" "YYBACKUP" "YYBACKUPCTX" "YYRESTORE" "YYRESTORECTX" "YYFILL" "YYSHIFT")
  (#offset! @injection.content 0 1 0 -1)
  (#set! injection.language "c"))

((comment) @injection.content
  (#set! injection.language "comment"))
