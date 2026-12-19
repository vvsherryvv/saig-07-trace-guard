from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .api.routes import router
from .core.paths import camera_frames_dir, root

app = FastAPI(docs_url=None, redoc_url=None)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
app.include_router(router)


@app.get("/static/index.html", include_in_schema=False)
def static_home():
    return FileResponse(root / "frontend/index.html")


app.mount("/static/src", StaticFiles(directory=root / "frontend/src"))
app.mount("/static", StaticFiles(directory=root / "frontend/public"))
app.mount("/sample_data", StaticFiles(directory=root / "sample_data"))
if camera_frames_dir.is_dir():
    app.mount("/camera_frames", StaticFiles(directory=camera_frames_dir))


@app.get("/")
def home():
    return FileResponse(root / "frontend/index.html")
