import tiktoken

_enc = tiktoken.get_encoding("cl100k_base")

CHUNK_SIZE = 500   # tokenlar
OVERLAP = 50       # tokenlar


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = OVERLAP) -> list[str]:
    """Matnni token-based chunklarga bo'ladi, overlap bilan."""
    tokens = _enc.encode(text)
    if not tokens:
        return []

    chunks = []
    start = 0
    while start < len(tokens):
        end = min(start + chunk_size, len(tokens))
        chunks.append(_enc.decode(tokens[start:end]))
        if end == len(tokens):
            break
        start = end - overlap

    return chunks
