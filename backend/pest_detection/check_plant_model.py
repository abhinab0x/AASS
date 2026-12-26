import argparse
import os
import sys

from contextlib import chdir
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch


# YOLO-World model configuration
BASE_MODEL = "yolov8m-worldv2.pt"
CANDIDATE = "plant-worldv2.pt"

# Plant parts to detect
PARTS = [
    "leaf",
    "plant stem",
    "flower",
    "plant root",
    "fruit",
    "flower bud",
    "tree branch",
    "tree trunk",
    "plant",
]

ROLES = (
    "aphids",
    "healthy",
    "no_plant",
)


def select_photos():
    parser = argparse.ArgumentParser(
        description="Test a candidate AASS plant detector locally."
    )

    parser.add_argument(
        "--aphids",
        type=Path,
        help="Photo of aphids on a plant"
    )

    parser.add_argument(
        "--healthy",
        type=Path,
        help="Healthy plant with no pests"
    )

    parser.add_argument(
        "--no-plant",
        type=Path,
        help="Insect with no plant visible"
    )

    args = vars(parser.parse_args())

    if not (Path.cwd() / "manage.py").is_file():
        raise SystemExit(
            "Run this command from the AASS backend "
            "folder containing manage.py."
        )

    # Open image selection windows
    if not any(args.values()):
        from tkinter import Tk, filedialog

        window = Tk()
        window.withdraw()

        prompts = [
            "1 of 3 - Original photo of aphids on a leaf",
            "2 of 3 - Healthy plant with no pests (Cancel to skip)",
            "3 of 3 - Insect with no plant visible (Cancel to skip)",
        ]

        try:
            for key, title in zip(ROLES, prompts):
                print(title, flush=True)

                name = filedialog.askopenfilename(
                    parent=window,
                    title=title,
                    filetypes=[
                        (
                            "Photos",
                            "*.jpg *.jpeg *.png *.webp"
                        ),
                        ("All", "*.*")
                    ]
                )

                if name:
                    args[key] = Path(name)

                elif key == "aphids":
                    raise SystemExit(
                        "Cancelled before loading any models."
                    )

        finally:
            window.destroy()

    photos = {
        key: path.resolve()
        for key, path in args.items()
        if path
    }

    for path in photos.values():
        if not path.is_file():
            raise SystemExit(
                f"Missing photo: {path}"
            )

    if len(set(photos.values())) < len(photos):
        raise SystemExit(
            "Choose a different photo for each test."
        )

    return photos


def load_candidate(folder):
    from ultralytics import YOLO, YOLOWorld

    dest = folder / CANDIDATE

    folder.mkdir(
        parents=True,
        exist_ok=True
    )

    # Verify the model task and configured classes
    def verify(path):
        model = YOLO(str(path))

        if (
            model.task != "detect"
            or list(model.names.values()) != PARTS
        ):
            raise RuntimeError(
                f"Unexpected model or labels in {path}. "
                "No settings were changed."
            )

        return model

    # Reuse the previously configured model
    if dest.is_file():
        print(
            f"Reusing local candidate: {dest}"
        )

        return verify(dest)

    print(
        "Preparing YOLO-World. The first run needs "
        "internet for weights and CLIP.",
        flush=True
    )

    # Configure and save the plant detection model
    with chdir(folder), TemporaryDirectory(dir=folder) as tmp:

        trial = Path(tmp) / CANDIDATE

        base = YOLOWorld(BASE_MODEL)

        base.set_classes(PARTS.copy())

        base.save(str(trial))

        del base

        verify(trial)

        if dest.exists():
            raise FileExistsError(
                f"Another process has created {dest}. "
                "Run again."
            )

        trial.rename(dest)

    print(
        f"Saved separate candidate: {dest}"
    )

    return verify(dest)


def summarize(role, response):
    data = response.data

    detail = str(
        data.get("detail", "")
    )

    if response.status_code == 200:
        prediction = data.get("prediction", {})

        name = str(
            prediction.get("pest_name", "")
        )

        score = prediction.get(
            "confidence",
            "?"
        )

        print(
            f"Plant accepted. Pest prediction: "
            f"{name} ({score}%)."
        )

        return (
            role == "aphids"
            and "aphid" in name.casefold()
        )

    print(
        f"HTTP {response.status_code}: {detail}"
    )

    if response.status_code != 400:
        return False

    if detail.startswith("No plant detected"):
        return role == "no_plant"

    if detail.startswith("No pest detected"):
        print(
            "Plant accepted. No eligible pest was found."
        )

        return role == "healthy"

    if detail.startswith(
        (
            "Unable to confirm",
            "Unable to confidently detect",
            "Unable to isolate",
            "Pest detected but",
        )
    ):
        print(
            "Plant accepted. The pest stage needs review."
        )

    return False


def run_checks(views, model, photos):
    from django.core.files import File

    outcomes = {}

    # Temporarily use YOLO-World with 12% plant confidence
    with (
        patch.object(views, "plant_model", model),
        patch.object(views, "PLANT_CONFIDENCE_THRESHOLD", 0.12),
    ):

        for role, path in photos.items():
            print(
                f"\n--- {role}: {path.name} ---",
                flush=True
            )

            with path.open("rb") as photo:

                request = SimpleNamespace(
                    FILES={
                        "image": File(
                            photo,
                            name=path.name
                        )
                    }
                )

                response = (
                    views.PestDetectionView().post(request)
                )

            outcomes[role] = summarize(
                role,
                response
            )

    # Display final test results
    print("\nResults")

    for role in ROLES:
        if role not in outcomes:
            result = "SKIPPED"

        elif outcomes[role]:
            result = "PASS"

        else:
            result = "CHECK"

        print(f"{role}: {result}")

    if all(
        outcomes.get(role, False)
        for role in ROLES
    ):
        print(
            "All three sample checks passed. "
            "Try additional photos before deployment."
        )

    else:
        print(
            "Keep your current settings while reviewing "
            "failed or skipped examples."
        )

    print(
        "The server and Django settings are unchanged. "
        "The original weights are intact."
    )

    return outcomes


def main():
    backend = Path.cwd()

    photos = select_photos()

    sys.path.insert(
        0,
        str(backend)
    )

    # Initialize Django settings
    os.environ.setdefault(
        "DJANGO_SETTINGS_MODULE",
        "config.settings"
    )

    import django

    django.setup()

    from django.conf import settings
    from pest_detection import views

    folder = Path(
        settings.PLANT_VALIDATOR_PATH
    ).resolve().parent

    candidate = load_candidate(folder)

    run_checks(
        views,
        candidate,
        photos
    )


if __name__ == "__main__":
    main()