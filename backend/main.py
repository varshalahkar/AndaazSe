from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from mangum import Mangum
from routes.media import router as media_router
from routes.recipes import router as recipes_router

app = FastAPI(title="AndaazSe API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(media_router)
app.include_router(recipes_router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "AndaazSe"}


handler = Mangum(app)
