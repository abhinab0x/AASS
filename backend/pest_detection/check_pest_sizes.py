import argparse
import os
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

SIZES = (1024, 640, 1280)
PLANT_THRESHOLD = 0.12
PHOTOS = {
    "Set_A": ("01_aphids_on_leaf.jpg", "02_basil.jpg", "03_fly_on_wall.jpg"),
    "Set_B": ("01_cotton_aphids.jpg", "02_cotton_plant.jpg", "03_grasshopper_on_wall.jpg"),
}
EXPECTED = ("aphids", "no pest", "no plant")


def select_folder():
    parser = argparse.ArgumentParser(description="Compare pest detection sizes on both AASS test sets.")
    parser.add_argument("folder", nargs="?", type=Path, help="Extracted folder containing Set_A and Set_B")
    root = parser.parse_args().folder
    if not (Path.cwd() / "manage.py").is_file():
        raise SystemExit("Run this script from the AASS backend folder containing manage.py.")
    if root is None:
        from tkinter import Tk, filedialog

        window = Tk()
        window.withdraw()
        title = "Select the extracted folder containing Set_A and Set_B"
        print(title, flush=True)
        try:
            chosen = filedialog.askdirectory(parent=window, title=title, mustexist=True)
        finally:
            window.destroy()
        if not chosen:
            raise SystemExit("Cancelled.")
        root = Path(chosen)

    root = root.resolve()
    if root.name in PHOTOS:
        root = root.parent
    for folder, names in PHOTOS.items():
        for name in names:
            path = root / folder / name
            if not path.is_file():
                raise SystemExit(f"Missing photo: {path}\nSelect the extracted folder containing both sets.")
    return root


def outcome(response):
    data = response.data
    if response.status_code == 200:
        prediction = data.get("prediction", {})
        name = str(prediction.get("pest_name", ""))
        print(f"Prediction: {name} ({prediction.get('confidence', '?')}%)")
        return "aphids" if "aphid" in name.casefold() else "other pest"

    detail = str(data.get("detail", ""))
    print(f"HTTP {response.status_code}: {detail}")
    if response.status_code != 400:
        return "error"
    if detail.startswith("No plant detected"):
        return "no plant"
    if detail.startswith("No pest detected"):
        return "no pest"
    if detail.startswith(("Unable to confirm", "Unable to isolate", "Pest detected but",
                          "Unable to confidently detect")):
        return "uncertain"
    return "error"


def compare_photo(views, plant, detector, path):
    from django.core.files import File

    plant_results = {}
    results = []

    # Use identical plant regions at every pest detector size for this photo.
    def plant_predict(**options):
        size = options["imgsz"]
        if size not in plant_results:
            plant_results[size] = plant.predict(**options)
        return plant_results[size]

    with patch.multiple(views, plant_model=SimpleNamespace(predict=plant_predict),
                        PLANT_CONFIDENCE_THRESHOLD=PLANT_THRESHOLD):
        for size in SIZES:
            print(f"\n--- {path.parent.name}/{path.name} | pest size {size} ---", flush=True)

            def pest_predict(*, _size=size, **options):
                options["imgsz"] = _size
                return detector.predict(**options)

            # The existing Django view still decides which crops and labels to accept.
            with patch.object(views, "detector_model", SimpleNamespace(predict=pest_predict)):
                with path.open("rb") as photo:
                    request = SimpleNamespace(FILES={"image": File(photo, name=path.name)})
                    response = views.PestDetectionView().post(request)
                results.append(outcome(response))
    return results


def run(views, plant, detector, root):
    rows = []
    for folder, names in PHOTOS.items():
        for name, expected in zip(names, EXPECTED, strict=True):
            path = root / folder / name
            results = compare_photo(views, plant, detector, path)
            rows.append((f"{folder}/{name}", expected, results))

    print("\nResults")
    print(f"{'Photo':<36}{'Expected':<14}" + "".join(f"{s:<14}" for s in SIZES))
    for name, expected, results in rows:
        print(f"{name:<36}{expected:<14}" + "".join(f"{r:<14}" for r in results))
    totals = [sum(results[i] == expected for _, expected, results in rows) for i in range(len(SIZES))]
    print(f"{'Correct out of 6':<50}" + "".join(f"{n:<14}" for n in totals))
    print("Uncertain means the view declined to identify a pest. Errors need a separate check.")
    print("This comparison leaves the server, settings and model files unchanged.")
    return rows


def main():
    backend = Path.cwd()
    root = select_folder()
    sys.path.insert(0, str(backend))
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    import django

    django.setup()
    from django.conf import settings
    from pest_detection import views
    from ultralytics import YOLO

    path = Path(settings.PLANT_VALIDATOR_PATH).resolve().with_name("plant-worldv2.pt")
    if not path.is_file():
        raise SystemExit(f"Missing {path}. Run check_plant_model.py first.")
    plant = YOLO(str(path))
    if plant.task != "detect" or "leaf" not in plant.names.values():
        raise SystemExit("The plant candidate must be a detector with the configured plant labels.")
    print(f"Plant candidate: {path.name} at {PLANT_THRESHOLD:.0%}")
    print(f"Weak pest cutoff: {views.DETECTION_CONFIDENCE_THRESHOLD:.0%}")
    print(f"Minimum classification score: {views.CONFIDENCE_THRESHOLD:.0%}")
    run(views, plant, views.get_detector_model(), root)


if __name__ == "__main__":
    main()