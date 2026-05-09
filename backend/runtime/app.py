"""Runtime 层 — FastAPI 应用入口

创建 FastAPI 实例，注册路由，配置 CORS。
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .accounts import router as accounts_router
from .auth import router as auth_router
from .claims import router as claims_router
from .dashboard import router as dashboard_router
from .reviews import router as reviews_router

app = FastAPI(title="RiskControl API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(accounts_router)
app.include_router(claims_router)
app.include_router(reviews_router)
app.include_router(dashboard_router)
