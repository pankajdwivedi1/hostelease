"""
Persistent JSONL worker for fast, exact 512-D ArcFace MobileFaceNet (w600k_mbf.onnx) extraction.
- Detection & 5-pt keypoints: InsightFace SCRFD (buffalo_l, already cached locally)
- Alignment: InsightFace face_align.norm_crop (exact 112x112 canonical template)
- Embedding: HostelEaze's exact public/models/w600k_mbf.onnx (bit-for-bit match with browser WASM!)
"""

import base64
import json
import os
import sys
import urllib.request

import cv2
import numpy as np
import onnxruntime as ort
from insightface.app import FaceAnalysis
from insightface.utils import face_align

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.abspath(os.path.join(BASE_DIR, "..", "public", "models", "w600k_mbf.onnx"))


def load_image(url_or_data: str):
    if url_or_data.startswith("data:"):
        if "," not in url_or_data:
            return None
        b64 = url_or_data.split(",", 1)[1]
        raw = base64.b64decode(b64)
    else:
        req = urllib.request.Request(
            url_or_data,
            headers={"User-Agent": "HostelEaze-Backfill/1.0"},
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read()
    arr = np.frombuffer(raw, dtype=np.uint8)
    return cv2.imdecode(arr, cv2.IMREAD_COLOR)


def main():
    app = FaceAnalysis(
        name="buffalo_l",
        allowed_modules=["detection"],
        providers=["CPUExecutionProvider"],
    )
    app.prepare(ctx_id=-1, det_size=(320, 320), det_thresh=0.35)

    mbf = ort.InferenceSession(MODEL_PATH, providers=["CPUExecutionProvider"])
    inp_name = mbf.get_inputs()[0].name

    # Signal ready
    sys.stdout.write(json.dumps({"ready": True}) + "\n")
    sys.stdout.flush()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            if req.get("cmd") == "quit":
                break
            src = req.get("dataUrl") or req.get("url") or ""
            img = load_image(src)
            if img is None:
                sys.stdout.write(json.dumps({"ok": False, "reason": "decode_failed"}) + "\n")
                sys.stdout.flush()
                continue

            faces = app.get(img)
            if not faces:
                sys.stdout.write(json.dumps({"ok": False, "reason": "no_face"}) + "\n")
                sys.stdout.flush()
                continue

            # Pick largest face in profile picture
            face = max(faces, key=lambda f: float((f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1])))
            kps = getattr(face, "kps", None)
            if kps is None or len(kps) < 5:
                sys.stdout.write(json.dumps({"ok": False, "reason": "no_kps"}) + "\n")
                sys.stdout.flush()
                continue

            # Exact 112x112 canonical InsightFace alignment (BGR -> RGB, normalized [-1, 1], NCHW)
            aligned_bgr = face_align.norm_crop(img, landmark=kps, image_size=112)
            aligned_rgb = cv2.cvtColor(aligned_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
            norm = (aligned_rgb - 127.5) / 127.5
            nchw = np.transpose(norm, (2, 0, 1))[None, ...]

            out = mbf.run(None, {inp_name: nchw})[0][0]
            l2 = float(np.linalg.norm(out))
            if not np.isfinite(l2) or l2 < 1e-12:
                sys.stdout.write(json.dumps({"ok": False, "reason": "bad_norm"}) + "\n")
                sys.stdout.flush()
                continue

            vec = [round(float(v / l2), 7) for v in out.tolist()]
            sys.stdout.write(json.dumps({"ok": True, "vec512": vec}) + "\n")
            sys.stdout.flush()
        except Exception as exc:
            sys.stdout.write(json.dumps({"ok": False, "reason": str(exc)[:180]}) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
