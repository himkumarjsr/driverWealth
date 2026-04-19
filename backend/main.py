import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

from .routers import auth, driver, plan

app = FastAPI(title="DriverWealth API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(driver.router, prefix="/api/driver", tags=["driver"])
app.include_router(plan.router, prefix="/api/plan", tags=["plan"])


@app.get("/api/health")
def health():
    anthropic_key = os.getenv("ANTHROPIC_API_KEY", "")
    groq_key = os.getenv("GROQ_API_KEY", "")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    if anthropic_key and anthropic_key not in ("", "your_api_key_here"):
        ai = {"provider": "anthropic", "model": "claude-opus-4-5", "status": "connected"}
    elif groq_key and groq_key not in ("", "your_groq_key_here"):
        ai = {"provider": "groq", "model": groq_model, "status": "connected"}
    else:
        ai = {"provider": "none", "model": None, "status": "fallback mode"}

    return {"status": "ok", "ai": ai, "drivers": 6}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
