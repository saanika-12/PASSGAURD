from flask import Flask, jsonify, render_template, request
from analyzer import analyze, generate

app = Flask(__name__)

@app.after_request
def no_store(resp):  # passwords are never cached
    resp.headers["Cache-Control"] = "no-store"
    return resp

@app.get("/")
def index():
    return render_template("index.html")

@app.post("/api/analyze")
def api_analyze():
    pw = (request.get_json(silent=True) or {}).get("password", "")
    if not isinstance(pw, str) or len(pw) > 256:
        return jsonify(error="Password must be text of 256 characters or fewer."), 400
    return jsonify(analyze(pw))

@app.post("/api/generate")
def api_generate():
    d = request.get_json(silent=True) or {}
    try:
        pw = generate(d.get("length", 16), bool(d.get("upper", True)), bool(d.get("lower", True)),
                      bool(d.get("digits", True)), bool(d.get("symbols", True)), bool(d.get("avoid_ambiguous", False)))
    except (ValueError, TypeError) as e:
        return jsonify(error=str(e)), 400
    return jsonify(password=pw)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)
