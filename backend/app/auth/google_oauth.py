import logging
import httpx
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Query, Request, status
from fastapi.responses import RedirectResponse, JSONResponse
from jose import jwt
from app.config import settings
from app.db.supabase_client import (
    get_supabase,
    upsert_user,
    store_oauth_token,
    get_oauth_token
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth/google", tags=["Google OAuth"])

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo"

SCOPES = [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
    "https://www.googleapis.com/auth/calendar.readonly"
]

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.JWT_EXPIRATION_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)

@router.get("/login")
async def google_login(state: Optional[str] = None):
    """Generates the Google OAuth authorization URL and redirects the user."""
    if not settings.GOOGLE_CLIENT_ID:
        # If client ID isn't configured, provide a descriptive JSON response
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"message": "Google Client ID is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env"}
        )

    scope_str = " ".join(SCOPES)
    auth_url = (
        f"{GOOGLE_AUTH_URL}?"
        f"client_id={settings.GOOGLE_CLIENT_ID}&"
        f"redirect_uri={settings.GOOGLE_REDIRECT_URI}&"
        f"response_type=code&"
        f"scope={scope_str}&"
        f"access_type=offline&"
        f"prompt=consent"
    )
    if state:
        auth_url += f"&state={state}"
    
    return RedirectResponse(url=auth_url)

@router.get("/callback")
async def google_callback(code: Optional[str] = None, error: Optional[str] = None, state: Optional[str] = None):
    """Handles OAuth callback, exchanges code for tokens, and persists user & tokens."""
    if error:
        logger.error(f"Google OAuth error: {error}")
        return RedirectResponse(url=f"{settings.FRONTEND_URL}/login?error={error}")

    if not code:
        raise HTTPException(status_code=400, detail="Authorization code missing")

    async with httpx.AsyncClient() as client:
        # 1. Exchange code for access & refresh token
        token_response = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "code": code,
                "grant_type": "authorization_code",
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )

        if token_response.status_code != 200:
            logger.error(f"Failed to fetch token from Google: {token_response.text}")
            return RedirectResponse(url=f"{settings.FRONTEND_URL}/login?error=token_exchange_failed")

        token_data = token_response.json()
        access_token = token_data.get("access_token")
        refresh_token = token_data.get("refresh_token")
        expires_in = token_data.get("expires_in", 3600)
        expires_at = datetime.utcnow() + timedelta(seconds=expires_in)

        # 2. Get user info from Google
        userinfo_response = await client.get(
            GOOGLE_USERINFO_URL,
            headers={"Authorization": f"Bearer {access_token}"}
        )

        if userinfo_response.status_code != 200:
            logger.error(f"Failed to fetch userinfo from Google: {userinfo_response.text}")
            return RedirectResponse(url=f"{settings.FRONTEND_URL}/login?error=userinfo_failed")

        user_info = userinfo_response.json()
        email = user_info.get("email")
        full_name = user_info.get("name")
        avatar_url = user_info.get("picture")
        google_id = user_info.get("id")

        # 3. Create or link user in Supabase
        supabase = get_supabase()
        
        # Check if user already exists in public.users by email
        existing_user_res = supabase.table("users").select("*").eq("email", email).execute()
        user_id = None
        if existing_user_res.data:
            user_id = existing_user_res.data[0]["id"]
            # Update user metadata
            upsert_user({
                "id": user_id,
                "email": email,
                "full_name": full_name,
                "avatar_url": avatar_url
            })
        else:
            # Create user in auth or public table
            # Try to query auth.admin or create user
            try:
                auth_res = supabase.auth.admin.create_user({
                    "email": email,
                    "email_confirm": True,
                    "user_metadata": {
                        "full_name": full_name,
                        "avatar_url": avatar_url,
                        "google_id": google_id
                    }
                })
                user_id = auth_res.user.id
            except Exception as e:
                logger.warning(f"Admin create_user failed, falling back to manual ID: {e}")
                # If admin API is unavailable, check if we can query by email or use gen_random_uuid
                import uuid
                user_id = str(uuid.uuid4())
                upsert_user({
                    "id": user_id,
                    "email": email,
                    "full_name": full_name,
                    "avatar_url": avatar_url
                })

        # 4. Store OAuth tokens
        store_oauth_token(
            user_id=user_id,
            provider="google",
            access_token=access_token,
            refresh_token=refresh_token,
            expires_at=expires_at.isoformat()
        )

        # 5. Generate internal JWT session token
        jwt_token = create_access_token({
            "sub": str(user_id),
            "email": email,
            "name": full_name,
            "avatar": avatar_url
        })

        # Redirect to frontend dashboard with token
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/dashboard?token={jwt_token}&user_id={user_id}&email={email}"
        )

async def get_valid_google_token(user_id: str) -> Optional[str]:
    """Retrieves a valid Google access token for user, refreshing if expired."""
    token_record = get_oauth_token(user_id, "google")
    if not token_record:
        return None

    access_token = token_record.get("access_token")
    refresh_token = token_record.get("refresh_token")
    expires_at_str = token_record.get("expires_at")

    is_expired = False
    if expires_at_str:
        try:
            expires_at = datetime.fromisoformat(expires_at_str.replace("Z", "+00:00"))
            if datetime.utcnow().timestamp() >= expires_at.timestamp() - 60:
                is_expired = True
        except Exception:
            is_expired = False

    if not is_expired and access_token:
        return access_token

    if not refresh_token:
        logger.warning(f"Google token expired for user {user_id} and no refresh token available.")
        return access_token

    # Refresh the token
    async with httpx.AsyncClient() as client:
        res = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        if res.status_code == 200:
            data = res.json()
            new_access_token = data.get("access_token")
            expires_in = data.get("expires_in", 3600)
            new_expires_at = datetime.utcnow() + timedelta(seconds=expires_in)
            store_oauth_token(
                user_id=user_id,
                provider="google",
                access_token=new_access_token,
                refresh_token=refresh_token,
                expires_at=new_expires_at.isoformat()
            )
            return new_access_token
        else:
            logger.error(f"Failed to refresh Google token for user {user_id}: {res.text}")
            return access_token
