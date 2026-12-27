import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl
import yt_dlp

app = FastAPI(title="Multimedia Downloader API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://haripaji.github.io",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=False,
    allow_methods=["POST", "GET", "OPTIONS"],
    allow_headers=["*"],
)


class ExtractRequest(BaseModel):
    url: HttpUrl


DIRECT_MEDIA_RE = re.compile(
    r"\.(mp4|webm|mov|mp3|wav|m4a|jpg|jpeg|png|gif|webp|pdf|zip)(\?.*)?$",
    re.IGNORECASE,
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/extract")
def extract_media(req: ExtractRequest):
    url = str(req.url)

    if DIRECT_MEDIA_RE.search(url):
        ext = url.split("?")[0].split(".")[-1].lower()
        is_img = ext in {"jpg", "jpeg", "png", "gif", "webp"}
        is_audio = ext in {"mp3", "wav", "m4a"}
        media_type = "photo" if is_img else ("audio" if is_audio else "file")
        filename = url.split("?")[0].split("/")[-1] or "Direct Media"
        return {
            "title": filename,
            "thumbnail": url if is_img else "",
            "media_type": media_type,
            "formats": [{"label": f"Download {ext.upper()}", "url": url, "ext": ext}],
        }

    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Extraction failed: {exc}")

    formats = []
    seen = set()

    for f in info.get("formats") or []:
        f_url = f.get("url")
        ext = (f.get("ext") or "").lower()
        vcodec = f.get("vcodec")
        acodec = f.get("acodec")
        height = f.get("height")

        if not f_url or ext in {"mhtml"}:
            continue

        if vcodec != "none" and acodec != "none" and height:
            label = f"{height}p {ext.upper()}"
        elif vcodec == "none" and acodec != "none":
            label = f"Audio {ext.upper()}"
        else:
            continue

        if label in seen:
            continue
        seen.add(label)
        formats.append({"label": label, "url": f_url, "ext": ext})

    if not formats and info.get("url"):
        ext = (info.get("ext") or "mp4").lower()
        formats.append({"label": f"Download {ext.upper()}", "url": info["url"], "ext": ext})

    if info.get("thumbnail"):
        formats.append(
            {"label": "Thumbnail JPG", "url": info["thumbnail"], "ext": "jpg"}
        )

    return {
        "title": info.get("title") or "Extracted Media",
        "thumbnail": info.get("thumbnail") or "",
        "media_type": "audio" if (formats and formats[0]["ext"] in {"mp3", "m4a", "opus"}) else "video",
        "formats": formats[:6],
    }
