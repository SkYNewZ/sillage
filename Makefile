.PHONY: start stop verify
start stop:
	bash scripts/manage.sh $@

verify:
	@for file in src/*.mjs test/*.mjs public/app.js; do node --check "$$file" || exit 1; done
	node --test test/*.test.mjs
