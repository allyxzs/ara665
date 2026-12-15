.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara665 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara665 demo

grafico:
	./bin/ara665 grafico > assets/grafico.svg

serve:
	./bin/ara665 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara665 grafico > /tmp/ara665-grafico-check.svg
	diff assets/grafico.svg /tmp/ara665-grafico-check.svg
	./bin/ara665 demo > /dev/null
	./bin/ara665 atender exemplo/conversa.json > /dev/null; test $$? -eq 2

clean:
	rm -rf node_modules dist
