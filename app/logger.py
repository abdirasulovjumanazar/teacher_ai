import logging
import logging.handlers
import os
import sys
from pathlib import Path

_RESET   = "\033[0m"
_BOLD    = "\033[1m"
_GREY    = "\033[38;5;245m"
_CYAN    = "\033[36m"
_GREEN   = "\033[32m"
_YELLOW  = "\033[33m"
_RED     = "\033[31m"
_MAGENTA = "\033[35m"

_LEVEL_COLORS = {
    "DEBUG":    _GREY,
    "INFO":     _GREEN,
    "WARNING":  _YELLOW,
    "ERROR":    _RED,
    "CRITICAL": _MAGENTA + _BOLD,
}


class _ColorFormatter(logging.Formatter):
    FMT = "{time} {level:<8} {name:<20} {msg}"

    def format(self, record: logging.LogRecord) -> str:
        color    = _LEVEL_COLORS.get(record.levelname, "")
        time_str = _GREY + self.formatTime(record, "%H:%M:%S") + _RESET
        level_str = color + _BOLD + record.levelname + _RESET
        name_str  = _CYAN + record.name + _RESET
        msg = record.getMessage()
        if record.exc_info:
            msg += "\n" + self.formatException(record.exc_info)
        return self.FMT.format(time=time_str, level=level_str, name=name_str, msg=msg)


class _PlainFormatter(logging.Formatter):
    def __init__(self):
        super().__init__(
            fmt="%(asctime)s %(levelname)-8s %(name)-20s %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )


def setup_logging(level: str = "INFO", log_dir: str = "logs") -> None:
    numeric_level = getattr(logging, level.upper(), logging.INFO)

    root = logging.getLogger()
    root.setLevel(numeric_level)
    root.handlers.clear()

    # Console
    console = logging.StreamHandler(sys.stderr)
    console.setLevel(numeric_level)
    console.setFormatter(_ColorFormatter())
    root.addHandler(console)

    # Fayl
    try:
        Path(log_dir).mkdir(exist_ok=True)
        file_h = logging.handlers.RotatingFileHandler(
            filename=os.path.join(log_dir, "edubot.log"),
            maxBytes=10 * 1024 * 1024,
            backupCount=5,
            encoding="utf-8",
        )
        file_h.setLevel(numeric_level)
        file_h.setFormatter(_PlainFormatter())
        root.addHandler(file_h)
    except OSError:
        pass

    # Uvicorn loglarini o'zimizning formatterga o'tkazamiz
    for name in ("uvicorn", "uvicorn.error"):
        lg = logging.getLogger(name)
        lg.handlers.clear()
        lg.propagate = True          # root ga uzatadi — bizning handler ishlaydi

    # Uvicorn access log (har bir HTTP so'rov) — o'chiramiz, bizda middleware bor
    logging.getLogger("uvicorn.access").propagate = False
    logging.getLogger("uvicorn.access").handlers.clear()

    # Shovqinli tashqi kutubxonalar
    for noisy in (
        "httpx", "httpcore", "asyncio", "watchfiles",
        "sqlalchemy.engine", "sqlalchemy.pool", "sqlalchemy.dialects",
        "uvicorn.error", "uvicorn",
    ):
        logging.getLogger(noisy).setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
