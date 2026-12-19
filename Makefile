.PHONY: run test lint check

run:
	PORT=8070 bash start.sh

lint:
	python3 -m py_compile app/main.py app/dashboard.py scripts/validate.py scripts/benchmark.py

test:
	PYTHONPATH=. .venv/bin/pytest -v
	node tests/test_conditions.js

check: lint test
