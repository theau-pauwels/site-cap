from flask import Blueprint, jsonify, request
from flask_login import login_required, current_user
import json
import os

from .models import Role

bp_committee = Blueprint("committee", __name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
COMMITTEE_FILE = os.path.join(BASE_DIR, "..", "committee.json")


def _default_data():
    return {
        "committee": [
            "Justin Duyckaerts",
            "Tom Boreux",
        ],
        "helpers": [
            "Kevin Dubrulle",
            "Hugo Lorenzoni",
        ],
    }


def _read_data():
    if not os.path.exists(COMMITTEE_FILE):
        return _default_data()
    try:
        with open(COMMITTEE_FILE, "r", encoding="utf-8") as fh:
            data = json.load(fh)
    except (json.JSONDecodeError, OSError):
        return _default_data()

    committee = data.get("committee")
    helpers = data.get("helpers")

    if not isinstance(committee, list):
        committee = _default_data()["committee"]
    if not isinstance(helpers, list):
        helpers = _default_data()["helpers"]

    return {"committee": committee, "helpers": helpers}


def _write_data(data):
    os.makedirs(os.path.dirname(COMMITTEE_FILE), exist_ok=True)
    with open(COMMITTEE_FILE, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2, ensure_ascii=False)


@bp_committee.get("/api/committee")
def get_committee():
    return jsonify(_read_data())


@bp_committee.route("/api/committee", methods=["PUT", "POST"])
@login_required
def update_committee():
    if current_user.role != Role.ADMIN:
        return jsonify({"error": "Forbidden"}), 403

    payload = request.get_json(silent=True) or {}
    committee = payload.get("committee", [])
    helpers = payload.get("helpers", [])

    if not isinstance(committee, list) or not all(isinstance(name, str) for name in committee):
        return jsonify({"error": "committee must be an array of strings"}), 400
    if not isinstance(helpers, list) or not all(isinstance(name, str) for name in helpers):
        return jsonify({"error": "helpers must be an array of strings"}), 400

    cleaned_committee = [name.strip() for name in committee if name and name.strip()]
    cleaned_helpers = [name.strip() for name in helpers if name and name.strip()]

    data = {"committee": cleaned_committee, "helpers": cleaned_helpers}
    _write_data(data)
    return jsonify(data)
