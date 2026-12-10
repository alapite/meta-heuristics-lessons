def main() -> None:
    import uvicorn

    uvicorn.run("meta_heuristics.web:app", host="127.0.0.1", port=8000)
