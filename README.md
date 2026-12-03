# PASSGUARD

Password strength analyzer and secure password generator. Python (Flask) backend, slider-style web interface.

## Features
- Strength result: **Weak / Medium / Strong**, a 0-100 score, entropy estimate and time-to-crack estimate
- Detects short passwords, repeated characters/chunks, sequences (abc, 123, qwerty) and common passwords (including leetspeak like `P@ssw0rd`)
- Recommendations tailored to each weakness found
- Secure generator using Python's `secrets` module (length 8-64, character sets, skip look-alikes), re-rolled if it contains repeats or sequences
- Copy button, show/hide toggles, settings saved locally (settings only, never passwords)

## Security logic (see `analyzer.py`)
Score = length (max 40: 2.5/char up to 16) + variety (10 per class) + long bonus (10 at 16+, 10 more at 20+), minus penalties:
common word -25 (and capped at Medium), repeats -15 / repeated chunk -10, sequence -15, single character class -15.
Caps: under 8 characters max 30; common password max 10. Weak < 40, Medium 40-69, Strong 70+.

Entropy = length x log2(pool size). Crack time assumes 10 billion guesses/second and is halved in effective strength when patterns are present. It is an estimate.

## Privacy
Passwords are sent only to the local Flask server (127.0.0.1) for scoring. They are never written to disk, logged, cached (`Cache-Control: no-store`) or uploaded. Do not test real passwords you still use; use examples.

## Setup
```
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py        # open http://127.0.0.1:5000
python test_passguard.py   # runs example passwords and generator checks
```

## Test examples
| Password | Result |
|---|---|
| password | Weak (common) |
| P@ssw0rd | Weak (common, leetspeak) |
| aaaaaa | Weak (short, repeated) |
| Summer2024 | Medium |
| correct-horse-battery | Strong |
| T7#qLm9!vXe2$Rp | Strong |
