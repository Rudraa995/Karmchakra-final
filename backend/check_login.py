"""Local helper: find out why login fails, and (optionally) reset a password.

Run it from the backend folder, in a NEW terminal (the server can keep running):
    python check_login.py

It uses the same database as your app (the DATABASE_URL in your .env file).
This is a developer tool for your own computer. Do not deploy it.
"""
from app.database import SessionLocal, engine
from app.auth_models import Registration
from app.routes.auth import password_hash


def check(stored_hash, password):
    """Return 'ok', 'wrong', or 'badhash'."""
    try:
        return "ok" if password_hash.verify(password, stored_hash) else "wrong"
    except Exception:
        return "badhash"


def main():
    db = SessionLocal()
    url = engine.url
    print()
    print(f"Database used by the app: '{url.database}' on {url.host}:{url.port}")
    users = db.query(Registration).order_by(Registration.id).all()
    print(f"Accounts in this database: {len(users)}")
    for u in users:
        start = (u.password_hash or "")[:10]
        print(f"   id={u.id}  email={u.email}  username={u.username}  active={u.is_active}  hash starts with {start!r}")
    if not users:
        print("\nNo accounts here. Create one on the sign-up page first, then run this again.")
        return

    print("\n--- Test a login ---")
    email = input("Email you use to log in: ").strip().lower()
    user = db.query(Registration).filter(Registration.email == email).first()
    if user is None:
        print(f"\nRESULT: there is NO account with the email '{email}' in this database.")
        print("Check the email list above. Either you typed a different email, or the account was")
        print("created in a different database. Fix: sign up again with the email from the list, or use an email shown above.")
        return

    password = input("Password (it will be visible, this is only a local test): ")
    result = check(user.password_hash, password)
    if result == "ok" and user.is_active:
        print("\nRESULT: email and password are CORRECT. Login should work.")
        print("If the website still says wrong password, refresh the page and make sure it uses http://127.0.0.1:8000.")
        return
    if result == "ok" and not user.is_active:
        print("\nRESULT: password is correct but the account is marked inactive (is_active = false).")
    elif result == "wrong":
        print("\nRESULT: the account exists, but the password does NOT match the saved one.")
    else:
        print("\nRESULT: the saved password is in an unknown format, so it cannot be checked.")

    answer = input("\nSet a NEW password for this account now? (y/n): ").strip().lower()
    if answer != "y":
        print("Nothing was changed.")
        return
    new_pw = input("New password (at least 8 characters): ")
    if len(new_pw) < 8:
        print("Too short. Nothing was changed.")
        return
    user.password_hash = password_hash.hash(new_pw)
    user.is_active = True
    db.commit()
    print(f"\nDONE. Now log in on the website with:  email = {user.email}   password = (the new one you typed)")


if __name__ == "__main__":
    main()