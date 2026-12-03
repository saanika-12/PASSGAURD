"""PASSGUARD security engine: rule-based strength analysis + secure generation.
Nothing here stores, logs or transmits passwords."""
import math, re, secrets, string

COMMON = {"password","123456","12345678","123456789","qwerty","abc123","111111","123123","letmein","welcome","admin","iloveyou","monkey","dragon","football","baseball","master","sunshine","princess","login","passw0rd","starwars","trustno1","1q2w3e4r","qwertyuiop","zaq12wsx","hello","freedom","whatever","shadow","superman","batman","access","flower","charlie","secret","000000","987654321"}
WORDS = ("password","qwerty","admin","welcome","letmein","iloveyou","dragon","monkey","login","secret","football","sunshine","abc123")
RUNS = ("abcdefghijklmnopqrstuvwxyz","0123456789","qwertyuiop","asdfghjkl","zxcvbnm")
LEET = str.maketrans("013457@$!", "oieastasi")
SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?"
AMBIGUOUS = set("Il1O0o")

def has_run(s):
    s = s.lower()
    return any(s[i:i+3] in r or s[i:i+3] in r[::-1] for i in range(len(s) - 2) for r in RUNS)

def patterns(pw):
    return {"repeat": bool(re.search(r"(.)\1{2,}", pw)),
            "chunk": bool(re.search(r"(.{2,4})\1", pw)),
            "seq": has_run(pw)}

def fmt_time(sec):
    if sec < 1: return "Instantly"
    for lim, name in ((60, "seconds"), (3600, "minutes"), (86400, "hours"), (31536000, "days")):
        if sec < lim:
            div = {"seconds": 1, "minutes": 60, "hours": 3600, "days": 86400}[name]
            return f"{sec/div:,.0f} {name}"
    y = sec / 31536000
    return "Billions of years" if y >= 1e9 else "Millions of years" if y >= 1e6 else f"{y:,.0f} years"

def analyze(pw):
    n = len(pw)
    if n == 0:
        return {"score": 0, "label": "", "entropy": 0, "crack_time": "-", "checks": [], "recommendations": ["Type or paste a password to analyze it."]}
    cls = {"lower": bool(re.search("[a-z]", pw)), "upper": bool(re.search("[A-Z]", pw)),
           "digit": bool(re.search(r"\d", pw)), "symbol": bool(re.search(r"[^A-Za-z0-9]", pw))}
    low = pw.lower(); norm = low.translate(LEET)
    common = low in COMMON or norm in COMMON
    word = any(w in norm for w in WORDS)
    p = patterns(pw)
    kinds = sum(cls.values())

    # Rule 1-3: length (max 40), variety (max 40), long-password bonus (max 20)
    score = min(n, 16) * 2.5 + 10 * kinds + (10 if n >= 16 else 0) + (10 if n >= 20 else 0)
    # Penalties for weak patterns
    if word: score -= 25
    if p["repeat"]: score -= 15
    elif p["chunk"]: score -= 10
    if p["seq"]: score -= 15
    if kinds == 1: score -= 15
    # Hard caps
    if n < 8: score = min(score, 30)
    if word: score = min(score, 59)
    if common: score = min(score, 10)
    score = int(max(0, min(100, score)))
    label = "Weak" if score < 40 else "Medium" if score < 70 else "Strong"

    pool = 26 * cls["lower"] + 26 * cls["upper"] + 10 * cls["digit"] + 32 * cls["symbol"]
    bits = n * math.log2(pool) if pool else 0
    eff = bits * (0.5 if (word or p["repeat"] or p["chunk"] or p["seq"]) else 1)
    crack = "Instantly" if common else fmt_time(2 ** (eff - 1) / 1e10)

    checks = [("At least 12 characters", n >= 12), ("Uppercase letter", cls["upper"]), ("Lowercase letter", cls["lower"]),
              ("Number", cls["digit"]), ("Symbol", cls["symbol"]), ("No repeated characters", not (p["repeat"] or p["chunk"])),
              ("No sequences (abc, 123, qwerty)", not p["seq"]), ("Not a common password", not (common or word))]
    rec = []
    if common: rec.append("This is one of the most common passwords. Attackers try it first, so replace it completely.")
    elif word: rec.append("It contains a common word, even with substitutions like @ for a. Drop the word.")
    if n < 12: rec.append(f"Make it longer: {n} characters is short. Aim for 12 or more, ideally 16+.")
    if p["repeat"] or p["chunk"]: rec.append("Avoid repeated characters or repeated chunks such as aaa or abab.")
    if p["seq"]: rec.append("Avoid sequences like abc, 123 or keyboard runs like qwerty.")
    missing = [k for k, v in (("uppercase letters", cls["upper"]), ("lowercase letters", cls["lower"]), ("numbers", cls["digit"]), ("symbols", cls["symbol"])) if not v]
    if missing: rec.append("Mix in " + ", ".join(missing) + ".")
    if not rec: rec.append("Good password. Use it for one account only, store it in a password manager, and turn on two-factor authentication.")
    elif label != "Strong": rec.append("Easiest fix: generate a random password in the Generate section.")
    return {"score": score, "label": label, "entropy": round(bits), "crack_time": crack,
            "checks": [{"label": a, "ok": b} for a, b in checks], "recommendations": rec}

def generate(length=16, upper=True, lower=True, digits=True, symbols=True, avoid_ambiguous=False):
    sets = []
    for on, chars in ((lower, string.ascii_lowercase), (upper, string.ascii_uppercase), (digits, string.digits), (symbols, SYMBOLS)):
        if on:
            sets.append("".join(c for c in chars if not (avoid_ambiguous and c in AMBIGUOUS)))
    if not sets: raise ValueError("Select at least one character set.")
    length = max(8, min(64, int(length)))
    pool = "".join(sets)
    for _ in range(100):  # re-roll if chance produced a repeat or sequence
        pw = [secrets.choice(s) for s in sets] + [secrets.choice(pool) for _ in range(length - len(sets))]
        secrets.SystemRandom().shuffle(pw)
        pw = "".join(pw)
        if not (patterns(pw)["repeat"] or patterns(pw)["seq"]): break
    return pw
