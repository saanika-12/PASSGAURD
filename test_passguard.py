from analyzer import analyze, generate
CASES = [("password", "Weak"), ("P@ssw0rd", "Weak"), ("aaaaaa", "Weak"), ("abc12345", "Weak"), ("Summer2024", "Medium"),
         ("Tr1cky-Lamp", "Medium"), ("correct-horse-battery", "Strong"), ("T7#qLm9!vXe2$Rp", "Strong")]
def test_examples():
    for pw, want in CASES:
        assert analyze(pw)["label"] == want, (pw, analyze(pw))
def test_generator():
    for n in (8, 16, 64):
        pw = generate(n); assert len(pw) == n and analyze(pw)["label"] == "Strong" or n == 8
    assert not set("Il1O0o") & set(generate(64, avoid_ambiguous=True))
    assert generate(20, upper=False, symbols=False, digits=False).islower()
if __name__ == "__main__":
    test_examples(); test_generator(); print("all tests passed")
