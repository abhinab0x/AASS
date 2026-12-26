import math
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps


PLANT = (
    "a photo of a crop plant with leaves",
    "a close-up of leaves with visible veins",
    "a photo of a plant stem or branch",
    "a close-up of a flower, bud or fruit on a plant",
    "a photo of exposed plant roots",
    "a macro photograph of an insect on a plant leaf",
    "a close-up of tiny insects feeding on a plant stem",
    "a group of insects on the underside of a leaf",
)

OTHER = (
    "a photo of an indoor object",
    "a close-up of a bare wall or floor",
    "a photo of an outdoor scene of bare rocks and dirt",
    "a close-up of an insect on someone's skin",
    "a macro photograph of an insect on a plain background",
    "an insect sitting on a painted wall",
    "an insect flying against the sky",
    "a group of insects on a hard surface",
)

WOODY_PLANT = (
    "a close-up of a woody tree branch with rough bark",
    "a macro photograph of an insect on a tree branch",
    "insects crawling on the bark of a tree trunk",
    "an insect clinging to a twig on a living plant",
)

LOOKALIKES = (
    "an insect on a wooden fence or sawn plank",
    "a close-up of an insect on a concrete wall",
    "an insect on a rough stone surface",
)

PROMPTS = PLANT + OTHER + WOODY_PLANT + LOOKALIKES


def unit_rows(tensor):
    rows = tensor.detach().float().cpu().numpy()
    lengths = np.linalg.norm(rows, axis=1, keepdims=True)

    if not np.isfinite(lengths).all() or (lengths <= 0).any():
        raise ValueError("Invalid CLIP feature vector.")

    return rows / lengths


class PlantContext:
    def __init__(self):
        from ultralytics.nn.text_model import build_text_model

        self.clip = build_text_model("clip:ViT-B/32", device="cpu")
        tokens = self.clip.tokenize(list(PROMPTS))
        self.text = unit_rows(self.clip.encode_text(tokens))

    def check(self, image, region="photo"):
        # Preserve image edges during CLIP preprocessing.
        side = max(image.size)

        square = ImageOps.pad(
            image,
            (side, side),
            color=(123, 117, 104),
        )

        features = unit_rows(self.clip.encode_image(square))
        scores = (features @ self.text.T)[0]

        plant_end = len(PLANT)
        other_end = plant_end + len(OTHER)
        bark_end = other_end + len(WOODY_PLANT)

        plant = float(scores[:plant_end].max())
        other = float(scores[plant_end:other_end].max())
        bark = float(scores[other_end:bark_end].max())
        surface = float(scores[bark_end:].max())

        original_match = plant > other

        # Allow a small tolerance for woody plant recognition.
        woody_match = (
            bark >= other - 0.005
            and bark > surface + 0.015
        )

        accepted = original_match or woody_match

        decision = (
            "plant" if original_match
            else "woody plant" if woody_match
            else "no plant"
        )

        print(
            f"  {region}: plant {plant:.4f}, other {other:.4f}, "
            f"bark {bark:.4f}, surface {surface:.4f} -> {decision}",
            flush=True,
        )

        return accepted


def pest_crops(image, coords):
    if not all(math.isfinite(v) for v in coords):
        return None

    x1, y1, x2, y2 = coords

    x1, y1 = max(0, math.floor(x1)), max(0, math.floor(y1))
    x2, y2 = min(image.width, math.ceil(x2)), min(image.height, math.ceil(y2))

    if x2 <= x1 or y2 <= y1:
        return None

    # Check the surroundings separately from the pest crop.
    pad = max(x2 - x1, y2 - y1, min(image.size) // 10)

    nearby = (
        max(0, x1 - pad),
        max(0, y1 - pad),
        min(image.width, x2 + pad),
        min(image.height, y2 + pad),
    )

    return image.crop((x1, y1, x2, y2)), image.crop(nearby)


def assess(image, context, views):
    if not context.check(image):
        return "no plant", ""

    det = views.get_detector_model().predict(
        source=image,
        imgsz=1024,
        conf=0.10,
        device="cpu",
        verbose=False,
    )[0]

    if det.boxes is None or not len(det.boxes):
        return "no pest", ""

    boxes = det.boxes
    pending = None

    for i in sorted(
        range(len(boxes)),
        key=lambda j: float(boxes.conf[j].item()),
        reverse=True,
    ):
        score = float(boxes.conf[i].item())

        if not math.isfinite(score) or score < 0.10:
            continue

        pair = pest_crops(image, boxes.xyxy[i].tolist())

        if pair is None:
            continue

        crop, nearby = pair

        if not context.check(nearby, "around insect"):
            continue

        result = views.get_model().predict(
            source=crop,
            imgsz=224,
            device="cpu",
            verbose=False,
        )[0]

        if result.probs is None:
            raise ValueError("Missing pest classification scores.")

        label = views.clean_name(
            result.names[int(result.probs.top1)]
        )

        detected = views.clean_name(
            det.names[int(boxes.cls[i].item())]
        )

        prob = float(result.probs.top1conf.item())

        print(
            f"  detector: {detected} {score:.2%} | "
            f"classifier: {label} {prob:.2%}"
        )

        if not math.isfinite(prob) or prob < views.CONFIDENCE_THRESHOLD:
            if pending is None:
                pending = ("uncertain", "")
            continue

        if (
            score < views.DETECTION_CONFIDENCE_THRESHOLD
            and detected.casefold() != label.casefold()
        ):
            if pending is None or pending[0] == "uncertain":
                pending = ("possible", label)
            continue

        return "identified", label

    return pending or ("no pest", "")


def check_case(path, context, views):
    with Image.open(path) as source:
        if source.width * source.height > views.MAX_IMAGE_PIXELS:
            raise ValueError("Photo exceeds the app's image size limit.")

        image = ImageOps.exif_transpose(source).convert("RGB")

    return assess(image, context, views)


def run(root, photos, expected, context, views):
    rows = []

    for folder, names in photos.items():
        for name, target in zip(names, expected, strict=True):
            print(f"\n{folder}/{name}", flush=True)

            status, label = check_case(
                root / folder / name,
                context,
                views,
            )

            plant_ok = (status == "no plant") == (target == "no plant")

            correct = status == target or (
                target == "aphids"
                and status == "identified"
                and "aphid" in label.casefold()
            )

            shown = (
                f"possible {label}"
                if status == "possible"
                else label or status
            )

            rows.append(
                (f"{folder}/{name}", target, shown, plant_ok, correct)
            )

    print("\nResults")

    print(
        f"{'Photo':<36}"
        f"{'Expected':<12}"
        f"{'Plant check':<14}"
        f"{'Overall':<10}"
        f"Output"
    )

    for name, target, shown, plant_ok, correct in rows:
        print(
            f"{name:<36}"
            f"{target:<12}"
            f"{'PASS' if plant_ok else 'CHECK':<14}"
            f"{'PASS' if correct else 'CHECK':<10}"
            f"{shown}"
        )

    print(
        f"Plant decisions correct: "
        f"{sum(row[3] for row in rows)}/{len(rows)}"
    )

    print(
        f"Full decisions correct:  "
        f"{sum(row[4] for row in rows)}/{len(rows)}"
    )

    print(
        "Possible labels count as unconfirmed. "
        "CLIP scores are similarities, not probabilities."
    )

    print(
        "Local trial only. Django settings and project weights are unchanged."
    )

    return rows


def main():
    backend = Path.cwd()

    if not (backend / "manage.py").is_file():
        raise SystemExit(
            "Run from the AASS backend folder containing manage.py."
        )

    sys.path.insert(0, str(backend))

    from pest_detection.check_pest_sizes import EXPECTED, PHOTOS, select_folder

    root = select_folder()

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

    import django

    django.setup()

    from pest_detection import views

    print(
        "Loading CLIP ViT-B/32. Internet may be needed if the weights are not cached.",
        flush=True,
    )

    context = PlantContext()

    run(root, PHOTOS, EXPECTED, context, views)


if __name__ == "__main__":
    main()