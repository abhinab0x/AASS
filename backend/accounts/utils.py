import re


def normalize_phone(value):
    value = value.strip()

    if value.startswith('+977'):
        value = value[4:]

    if not re.fullmatch(r'9[678][0-9]{8}', value):
        raise ValueError(
            'Enter a valid Nepalese mobile number.'
        )

    return '+977' + value