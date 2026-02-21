from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
import logging
# Suppress passlib's harmless warning about not being able to read bcrypt version.
# passlib 1.7.4 tries to access bcrypt.__about__.__version__ which doesn't exist
# in bcrypt 4.x. The log message is "(trapped) error reading bcrypt version".
logging.getLogger("passlib.handlers.bcrypt").setLevel(logging.ERROR)
from passlib.context import CryptContext
from config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt
