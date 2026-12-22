"""Supplement the original parser with exact matches from the donor Trie."""
import json
import logging
import re
import subprocess
from pathlib import Path
from backend.skill_normalizer import normalize_skills

logger = logging.getLogger(__name__)
BRIDGE = Path(__file__).parent / 'donor_extractor' / 'bridge.js'
EXCLUDED = re.compile(r'\b(?:no experience|not experienced|not familiar|unfamiliar|never used|do not know|currently learning|still learning|planning to learn|interested in learning|beginner in|not skilled|without experience|no knowledge|not proficient|no skills|no|not|without)\b', re.I)

def supplement_skills(text, existing):
    # Avoid treating negative claims or tentative learning as proven skills.
    evidence = '\n'.join(line for line in text.splitlines() if not EXCLUDED.search(line))
    try:
        result = subprocess.run(['node', str(BRIDGE)], input=evidence, encoding='utf-8', capture_output=True, timeout=15, check=True)
        data = json.loads(result.stdout)
        fuzzy = {item['skill'] for item in data['fuzzy']}
        exact = [skill for skill in data['skills'] if skill not in fuzzy]
        return normalize_skills([*existing, *exact])
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError):
        logger.warning('Donor extractor unavailable; preserving original parser output.')
        return list(existing)
