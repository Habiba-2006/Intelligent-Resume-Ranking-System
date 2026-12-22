import re

EMAIL_PATTERN = re.compile(
    r"(?<![\w.+-])[A-Za-z0-9_%+-]+"
    r"(?:\.[A-Za-z0-9_%+-]+)*"
    r"@[A-Za-z0-9-]+"
    r"(?:\.[A-Za-z0-9-]+)*"
    r"\.[A-Za-z]{2,63}\b"
)

PHONE_PATTERN = re.compile(
    r"(?<![\w\d+])"
    r"(?:\+|00)?"
    r"(?:\(\d{1,4}\)|\d)"
    r"[\d ()\-.]{7,30}\d"
    r"(?![\w\d])"
)

CONTACT_LABEL = re.compile(
    r"\b(?:phone|mobile|telephone|tel|"
    r"cell|whatsapp|contact(?: number)?)\b",
    re.IGNORECASE
)

STOP_HEADING = re.compile(
    r"^(?:professional summary|summary|profile|"
    r"objective|career objective|technical skills|"
    r"skills|education|academic background|"
    r"experience|work experience|"
    r"professional experience|employment history|"
    r"projects|certifications|"
    r"additional qualifications|references|referees)"
    r"\s*(?::|$)",
    re.IGNORECASE
)

def extract_contact_information(text):
    email = None
    phone = None
    phone_candidates = []

    for raw_line in text.splitlines()[:30]:
        line = raw_line.strip()

        if STOP_HEADING.match(line):
            break

        if not email:
            match = EMAIL_PATTERN.search(line)
            if match and len(match.group()) <= 255:
                email = match.group()

        labeled = bool(CONTACT_LABEL.search(line))
        phone_text = EMAIL_PATTERN.sub(" ", line)

        for match in PHONE_PATTERN.finditer(phone_text):
            value = match.group().strip()
            digits = re.sub(r"\D", "", value)

            if value.startswith("00"):
                digits = digits[2:]

            if not 10 <= len(digits) <= 15:
                continue

            # Exclude Pakistani national ID formats.
            if re.fullmatch(r"\d{5}-\d{7}-\d", value):
                continue

            # Reject common date-like formats.
            if re.fullmatch(
                r"\d{4}[-.]\d{1,2}[-.]\d{1,2}",
                value
            ):
                continue

            # Unlabeled numbers require stronger evidence.
            plausible = (
                value.startswith(("+", "00"))
                or (
                    len(digits) == 11
                    and digits.startswith("03")
                )
                or (
                    len(digits) == 10
                    and bool(re.search(r"[ ()-]", value))
                )
            )

            if not labeled and not plausible:
                continue

            phone_candidates.append(
                (0 if labeled else 1, value)
            )

    if phone_candidates:
        phone_candidates.sort(key=lambda item: item[0])
        phone = phone_candidates[0][1]

    return {
        "email": email,
        "phone": phone
    }
