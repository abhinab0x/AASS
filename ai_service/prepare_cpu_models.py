import hashlib

from pathlib import Path

from config import load_settings


WHISPER_CPU_REPO = (
    "Dragneel/whisper-medium-nepali-openslr-ct2"
)

WHISPER_ORIGINAL_REPO = (
    "Dragneel/whisper-medium-nepali-openslr"
)

QWEN_CPU_REPO = (
    "unsloth/Qwen3-4B-Instruct-2507-GGUF"
)

QWEN_FILENAME = (
    "Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
)

QWEN_SHA256 = (
    "3605803b982cb64aead44f6c1b2ae36e3"
    "acdb41d8e46c8a94c6533bc4c67e597"
)


def verify_qwen_model(model_path: Path) -> None:

    if not model_path.is_file():

        raise FileNotFoundError(
            f"Qwen model not found: {model_path}"
        )

    with model_path.open("rb") as model_file:

        checksum = hashlib.file_digest(
            model_file,
            "sha256"
        ).hexdigest()

    if checksum != QWEN_SHA256:

        raise RuntimeError(
            "Qwen model checksum verification failed."
        )


def prepare_whisper(model_path: Path) -> None:

    from huggingface_hub import hf_hub_download

    model_path.mkdir(
        parents=True,
        exist_ok=True
    )

    print("\nPreparing CPU Whisper model...")

    model_files = (
        "model.bin",
        "config.json",
        "vocabulary.json"
    )

    for filename in model_files:

        hf_hub_download(
            repo_id=WHISPER_CPU_REPO,
            filename=filename,
            local_dir=model_path
        )

    # Download tokenizer and preprocessing files
    # from the original fine-tuned model
    additional_files = (
        "tokenizer.json",
        "preprocessor_config.json"
    )

    for filename in additional_files:

        hf_hub_download(
            repo_id=WHISPER_ORIGINAL_REPO,
            filename=filename,
            local_dir=model_path
        )

    print("CPU Whisper model prepared successfully.")


def prepare_qwen(model_path: Path) -> None:

    from huggingface_hub import hf_hub_download

    model_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    print("\nPreparing CPU Qwen model...")

    # Avoid downloading an existing verified model
    if model_path.is_file():

        verify_qwen_model(model_path)

        print("Qwen model already exists and is verified.")

        return

    downloaded_path = Path(
        hf_hub_download(
            repo_id=QWEN_CPU_REPO,
            filename=QWEN_FILENAME,
            local_dir=model_path.parent
        )
    )

    # Verify download integrity
    verify_qwen_model(downloaded_path)

    # Rename to match the configured path
    if downloaded_path != model_path:

        downloaded_path.rename(model_path)

    print("CPU Qwen model prepared successfully.")


def main() -> None:

    settings = load_settings()

    print("AgroSense CPU model preparation")

    prepare_whisper(
        settings.cpu_whisper_model_path
    )

    prepare_qwen(
        settings.cpu_qwen_model_path
    )

    print("\nAll CPU model files are ready.")


if __name__ == "__main__":

    main()