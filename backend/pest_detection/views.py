from django.shortcuts import render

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

MODEL_PATH = settings.PEST_MODEL_PATH

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 25_000_000

model = None
model_lock = Lock()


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

        # Validate and read the uploaded image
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

        # Perform classification
        try:

            with model_lock:

                pest_model = get_model()

                result = pest_model.predict(
                    source=image,
                    imgsz=224,
                    device="cpu",
                    verbose=False
                )[0]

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
                "low_confidence":
                    best_prediction["confidence"] < 50,
                "model": "YOLOv8s-cls"
            })

        except Exception:

            logger.exception("Pest prediction failed")

            return Response(
                {"detail": "Pest recognition is currently unavailable."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )