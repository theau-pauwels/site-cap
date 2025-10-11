from flask_migrate import upgrade
from werkzeug.security import generate_password_hash

from app import create_app
from app.models import db, User, Role

app = create_app()
with app.app_context():
    # Ensure database schema exists before querying.
    try:
        upgrade()
    except Exception as exc:
        print("Migration upgrade failed, attempting db.create_all() instead:", exc)
        db.create_all()

    email = "admin@example.com"
    user = User.query.filter_by(email=email.lower()).first()
    if user:
        print("Admin déjà existant:", email)
    else:
        u = User(
            email=email.lower(),
            prenom="Admin",
            nom="Root",
            password_hash=generate_password_hash("monpass"),
            role=Role.ADMIN,
            is_active=True  # 🔹 permet login immédiat
        )
        db.session.add(u)
        db.session.commit()
        print("Admin créé:", email, "/ monpass")
