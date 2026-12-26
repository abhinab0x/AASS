import logging
import math
from functools import lru_cache

from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework import status
from rest_framework.response import Response

from . import views as base
from .plant_context import PlantContext, pest_crops


logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _context():
    return PlantContext()


def _has_plant(image, region):
    # Bound memory before PlantContext pads a wide or tall photo to a square.
    if max(image.size) > 2048:
        image = image.copy()
        image.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
    return _context().check(image, region)


def _message(outcome, detail, **extra):
    return Response(
        {"detail": detail, "outcome": outcome, "low_confidence": True, **extra},
        status=status.HTTP_400_BAD_REQUEST,
    )


def _prediction(result):
    top5 = []
    for index in result.probs.top5:
        index = int(index)
        value = float(result.probs.data[index].item())
        if not math.isfinite(value):
            raise ValueError("Invalid classification score.")
        top5.append({
            "class_id": index,
            "pest_name": base.clean_name(result.names[index]),
            "confidence": round(value * 100, 2),
        })
    return Response({
        "prediction": top5[0],
        "top5": top5,
        "low_confidence": False,
        "model": "YOLOv8s-cls",
    })


def _predict(image):
    if not _has_plant(image, "photo"):
        return _message("no_plant", "No plant detected.")

    detection = base.get_detector_model().predict(
        source=image, imgsz=1024, conf=0.10, device="cpu", verbose=False
    )[0]
    boxes = detection.boxes
    if boxes is None or len(boxes) == 0:
        return _message("no_pest", "No pest detected.")

    possible = None
    uncertain = False
    scores = boxes.conf.tolist()
    for i in sorted(range(len(boxes)), key=scores.__getitem__, reverse=True):
        score = float(scores[i])
        if not math.isfinite(score) or score < 0.10:
            continue

        pair = pest_crops(image, boxes.xyxy[i].tolist())
        if pair is None:
            uncertain = True
            continue
        crop, nearby = pair

        # A crop covering the whole photo adds no independent evidence.
        if nearby.size == image.size:
            logger.debug("The surrounding crop covers the whole photo.")
        elif not _has_plant(nearby, "around insect"):
            continue

        result = base.get_model().predict(
            source=crop, imgsz=224, device="cpu", verbose=False
        )[0]
        if result.probs is None:
            raise ValueError("Missing pest classification scores.")
        prob = float(result.probs.top1conf.item())
        if not math.isfinite(prob) or prob < base.CONFIDENCE_THRESHOLD:
            uncertain = True
            continue

        label = base.clean_name(result.names[int(result.probs.top1)])
        detected = base.clean_name(detection.names[int(boxes.cls[i].item())])
        if score < base.DETECTION_CONFIDENCE_THRESHOLD and detected.casefold() != label.casefold():
            # Keep the strongest tentative result while looking for a confirmed match.
            if possible is None:
                possible = result
            continue
        return _prediction(result)

    if possible is not None:
        response = _prediction(possible)
        response.data.update({
            "low_confidence": False,
            "outcome": "possible",
            "possible_pest": response.data["prediction"]["pest_name"],
        })
        return response

    if uncertain:
        return _message(
            "uncertain",
            "Unable to identify the pest confidently. Please upload a clearer photo.",
        )
    return _message("no_pest", "No pest detected.")


class PestDetectionView(base.PestDetectionView):
    def post(self, request):
        upload = request.FILES.get("image")
        if upload is None:
            return Response({"detail": "Please upload an image."}, status=400)
        if upload.size > base.MAX_FILE_SIZE:
            return Response({"detail": "Image must be smaller than 10 MB."}, status=400)

        try:
            with Image.open(upload) as source:
                if source.format not in {"JPEG", "PNG", "WEBP"}:
                    return Response({"detail": "Use a JPG, PNG or WEBP image."}, status=400)
                if source.width * source.height > base.MAX_IMAGE_PIXELS:
                    return Response({"detail": "Image resolution is too large."}, status=400)
                image = ImageOps.exif_transpose(source).convert("RGB")
        except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
            return Response({"detail": "Invalid image file."}, status=400)

        try:
            with base.model_lock:
                return _predict(image)
        except Exception:
            logger.exception("Pest prediction failed")
            return Response(
                {"detail": "Pest recognition is currently unavailable."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )