.PHONY: run test lint check

run:
	PORT=8070 bash start.sh

lint:
	python3 -m py_compile main.py dashboard.py validate.py benchmark.py

test:
	PYTHONPATH=. .venv/bin/pytest -v
	node test_conditions.js

check: lint test
