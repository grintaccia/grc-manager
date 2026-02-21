from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from google.oauth2 import id_token
from google.auth.transport import requests
from database import get_db
from runtime_settings import get_setting, get_setting_int
import models, schemas, auth, dependencies

router = APIRouter(tags=["Authentication"])


def _token_expiry_minutes() -> int:
    return get_setting_int("access_token_expire_minutes", 30)


@router.post("/token", response_model=schemas.Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not user.hashed_password or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    access_token_expires = timedelta(minutes=_token_expiry_minutes())
    access_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/auth/google", response_model=schemas.Token)
async def google_login(token_data: dict, db: Session = Depends(get_db)):
    google_client_id = get_setting("google_client_id")
    if not google_client_id:
        raise HTTPException(status_code=400, detail="Google SSO is not configured")

    try:
        token = token_data.get("credential")
        # Verify the token with Google using runtime setting
        idinfo = id_token.verify_oauth2_token(token, requests.Request(), google_client_id)

        # ID token is valid. Get the user's Google Account ID from the decoded token.
        email = idinfo['email']
        name = idinfo.get('name')
        
        # Check if user exists
        user = db.query(models.User).filter(models.User.email == email).first()
        if not user:
            # Auto-provision user
            user = models.User(
                email=email,
                full_name=name,
                source="google",
                role=models.Role.VIEWER # Default role
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        elif not user.is_active:
             raise HTTPException(status_code=400, detail="Inactive user")

        access_token_expires = timedelta(minutes=_token_expiry_minutes())
        access_token = auth.create_access_token(
            data={"sub": user.email}, expires_delta=access_token_expires
        )
        return {"access_token": access_token, "token_type": "bearer"}
        
    except ValueError:
        # Invalid token
        raise HTTPException(status_code=401, detail="Invalid Google token")
