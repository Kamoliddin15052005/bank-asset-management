from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import assets, employees, analytics

# Create all tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Bank Asset Management API",
    description="Smart Banking - Office Asset Lifecycle Management System",
    version="1.0.0"
)

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(assets.router)
app.include_router(employees.router)
app.include_router(analytics.router)


@app.get("/")
def root():
    return {
        "message": "Bank Asset Management API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
def health():
    return {"status": "ok"}
