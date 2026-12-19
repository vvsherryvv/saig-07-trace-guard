import pytest


@pytest.fixture(scope="module")
def client():
    from fastapi.testclient import TestClient

    from backend.app import main

    return TestClient(main.app)
