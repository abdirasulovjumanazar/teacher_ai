import uvicorn

from app.logger import setup_logging

setup_logging(level="INFO")

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8080,
        reload=True,
        log_config=None,
        access_log=False,
    )
