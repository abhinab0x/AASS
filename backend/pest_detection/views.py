import math
import logging
import re
from threading import Lock

from django.conf import settings
from PIL import Image, ImageOps, UnidentifiedImageError

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser
from rest_framework import status

from ultralytics import YOLO


logger = logging.getLogger(__name__)

# Model paths
MODEL_PATH = settings.PEST_MODEL_PATH
DETECTOR_PATH = settings.PEST_DETECTOR_PATH
PLANT_PATH = settings.PLANT_VALIDATOR_PATH

# Image upload limits
MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000

# Confidence thresholds
CONFIDENCE_THRESHOLD = 0.80
DETECTION_CONFIDENCE_THRESHOLD = 0.30
PLANT_CONFIDENCE_THRESHOLD = 0.30

# Cache models and prevent simultaneous inference
model = None
detector_model = None
plant_model = None
model_lock = Lock()


def get_plant_model():
    global plant_model

    if plant_model is None:
        if not PLANT_PATH.is_file():
            raise FileNotFoundError(
                "Plant validator model not found."
            )

        validator = YOLO(str(PLANT_PATH))

        if validator.task != "detect":
            raise ValueError("Invalid plant detection model.")

        plant_model = validator

    return plant_model


def get_model():
    global model

    if model is None:
        if not MODEL_PATH.is_file():
            raise FileNotFoundError("Pest model not found.")

        loaded_model = YOLO(str(MODEL_PATH))

        if loaded_model.task != "classify":
            raise ValueError("Invalid classification model.")

        model = loaded_model

    return model


def get_detector_model():
    global detector_model

    if detector_model is None:
        if not DETECTOR_PATH.is_file():
            raise FileNotFoundError(
                "Pest detection model not found."
            )

        loaded_detector = YOLO(str(DETECTOR_PATH))

        if loaded_detector.task != "detect":
            raise ValueError("Invalid detection model.")

        detector_model = loaded_detector

    return detector_model


def clean_name(name):
    name = re.sub(r"^\d+_", "", name)
    return name.replace("_", " ").title()


class PestDetectionView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request):
        uploaded_image = request.FILES.get("image")

        if uploaded_image is None:
            return Response(
                {"detail": "Please upload an image."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if uploaded_image.size > MAX_FILE_SIZE:
            return Response(
                {"detail": "Image must be smaller than 10 MB."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate image format and resolution
        try:
            with Image.open(uploaded_image) as source:
                if source.format not in ["JPEG", "PNG", "WEBP"]:
                    return Response(
                        {"detail": "Use a JPG, PNG or WEBP image."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if source.width * source.height > MAX_IMAGE_PIXELS:
                    return Response(
                        {"detail": "Image resolution is too large."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                image = ImageOps.exif_transpose(
                    source
                ).convert("RGB")

        except (
            UnidentifiedImageError,
            OSError,
            Image.DecompressionBombError
        ):
            return Response(
                {"detail": "Invalid image file."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            with model_lock:

                # Retry plant detection at a smaller image size if needed
                plant_regions = []

                for size in (1280, 640):
                    plant_result = get_plant_model().predict(
                        source=image,
                        imgsz=size,
                        conf=0.05,
                        device="cpu",
                        verbose=False
                    )[0]

                    parts = plant_result.boxes

                    if parts is None or len(parts) == 0:
                        print(
                            f"Plant {size}: no candidates at 5%"
                        )
                        continue

                    best = int(parts.conf.argmax().item())

                    label = plant_result.names[
                        int(parts.cls[best].item())
                    ]

                    score = float(parts.conf[best].item())

                    # Accept plant regions with at least 30% confidence
                    plant_regions = parts.xyxy[
                        parts.conf >= PLANT_CONFIDENCE_THRESHOLD
                    ].tolist()

                    print(
                        f"Plant {size}: {label} {score:.2%}, "
                        f"accepted={len(plant_regions)}"
                    )

                    if plant_regions:
                        break

                if not plant_regions:
                    return Response(
                        {
                            "detail": "No plant detected.",
                            "low_confidence": True
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Detect potential pests
                pest_detector = get_detector_model()

                detection_result = pest_detector.predict(
                    source=image,
                    imgsz=1024,
                    conf=0.10,
                    device="cpu",
                    verbose=False
                )[0]

                boxes = detection_result.boxes

                # Display detection results in the terminal
                print("Plant regions:", len(plant_regions))

                if boxes is not None and len(boxes) > 0:
                    print("Pests detected:", len(boxes))

                    for box in boxes:
                        class_id = int(box.cls.item())

                        print(
                            "Pest:",
                            detection_result.names[class_id],
                            "Confidence:",
                            round(float(box.conf.item()) * 100, 2),
                            "%"
                        )
                else:
                    print("No pests detected by pest-detector.pt")

                # Select the most confident pest centered in a plant region
                best_box_index = None
                detection_confidence = -math.inf

                if boxes is not None:
                    for index, (x1, y1, x2, y2) in enumerate(
                        boxes.xyxy.tolist()
                    ):
                        score = float(boxes.conf[index].item())

                        if (
                            not math.isfinite(score)
                            or score <= detection_confidence
                        ):
                            continue

                        cx = (x1 + x2) / 2
                        cy = (y1 + y2) / 2

                        if any(
                            left <= cx <= right
                            and top <= cy <= bottom
                            for left, top, right, bottom
                            in plant_regions
                        ):
                            best_box_index = index
                            detection_confidence = score

                if best_box_index is None:
                    print("No eligible pest inside a plant region.")

                    return Response(
                        {
                            "detail": (
                                "No pest detected. Please upload "
                                "a clear image of a pest."
                            ),
                            "low_confidence": True
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Keep crop coordinates within image boundaries
                x1, y1, x2, y2 = (
                    boxes.xyxy[best_box_index].tolist()
                )

                x1 = max(0, math.floor(x1))
                y1 = max(0, math.floor(y1))
                x2 = min(image.width, math.ceil(x2))
                y2 = min(image.height, math.ceil(y2))

                if x2 <= x1 or y2 <= y1:
                    return Response(
                        {
                            "detail": (
                                "Unable to isolate the pest. "
                                "Please upload another image."
                            ),
                            "low_confidence": True
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Classify the selected pest crop
                cropped_image = image.crop(
                    (x1, y1, x2, y2)
                )

                pest_model = get_model()

                result = pest_model.predict(
                    source=cropped_image,
                    imgsz=224,
                    device="cpu",
                    verbose=False
                )[0]

                if result.probs is None:
                    raise ValueError(
                        "Classification probabilities unavailable."
                    )

                classification_confidence = float(
                    result.probs.top1conf.item()
                )

                detector_id = int(
                    boxes.cls[best_box_index].item()
                )

                detected = clean_name(
                    detection_result.names[detector_id]
                )

                classified = clean_name(
                    result.names[int(result.probs.top1)]
                )

                # Display detection and classification confidence
                print(
                    f"Selected on plant: {detected} "
                    f"({detection_confidence:.2%}) | "
                    f"Classifier: {classified} "
                    f"({classification_confidence:.2%})"
                )

                # Weak detections require agreement between both models
                if detection_confidence < DETECTION_CONFIDENCE_THRESHOLD and (
                    not math.isfinite(classification_confidence)
                    or classification_confidence < CONFIDENCE_THRESHOLD
                    or detected.casefold() != classified.casefold()
                ):
                    return Response(
                        {
                            "detail": (
                                "Unable to confirm a pest. Please upload a "
                                "closer photo showing the insect on the plant."
                            ),
                            "low_confidence": True,
                            "confidence": round(
                                detection_confidence * 100, 2
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Reject classifications below 80% confidence
                if (
                    not math.isfinite(classification_confidence)
                    or classification_confidence < CONFIDENCE_THRESHOLD
                ):
                    return Response(
                        {
                            "detail": (
                                "Pest detected but unable to "
                                "identify its species confidently. "
                                "Please upload a clearer image."
                            ),
                            "low_confidence": True,
                            "confidence": (
                                round(classification_confidence * 100, 2)
                                if math.isfinite(classification_confidence)
                                else None
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Prepare the top five predictions
                predictions = []

                for class_id in result.probs.top5:
                    confidence = float(
                        result.probs.data[class_id].item()
                    )

                    predictions.append({
                        "class_id": int(class_id),
                        "pest_name": clean_name(
                            result.names[class_id]
                        ),
                        "confidence": round(
                            confidence * 100, 2
                        )
                    })

            best_prediction = predictions[0]

            return Response({
                "prediction": best_prediction,
                "top5": predictions,
                "low_confidence": False,
                "model": "YOLOv8s-cls"
            })

        except Exception:
            logger.exception("Pest prediction failed")

            return Response(
                {
                    "detail": (
                        "Pest recognition is currently unavailable."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )