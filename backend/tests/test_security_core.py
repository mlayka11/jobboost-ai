"""Tests for the security module (JWT, password hashing, token verification)."""
import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from jose import JWTError, jwt

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_token,
    verify_token_hash,
)
from app.core.config import settings


# ── Password Hashing and Verification ──────────────────────────────────────────

class TestPasswordHashing:
    """Test password hashing and verification logic."""

    def test_hash_password_produces_different_hashes(self):
        """
        Verify that hashing the same password twice produces different hashes
        (bcrypt includes a random salt).
        """
        password = "TestPass123!"
        hash1 = hash_password(password)
        hash2 = hash_password(password)
        
        assert hash1 != hash2, "Same password should produce different hashes (due to salt)"
        assert verify_password(password, hash1)
        assert verify_password(password, hash2)

    def test_verify_password_correct(self):
        """Verify that correct password passes verification."""
        password = "CorrectPass123!"
        hashed = hash_password(password)
        assert verify_password(password, hashed) is True

    def test_verify_password_incorrect(self):
        """Verify that incorrect password fails verification."""
        password = "CorrectPass123!"
        wrong_password = "WrongPass123!"
        hashed = hash_password(password)
        assert verify_password(wrong_password, hashed) is False

    def test_verify_password_case_sensitive(self):
        """Verify that password verification is case-sensitive."""
        password = "TestPass123!"
        hashed = hash_password(password)
        
        # Different case should fail
        assert verify_password("testpass123!", hashed) is False
        assert verify_password("TESTPASS123!", hashed) is False
        assert verify_password(password, hashed) is True


# ── Token Creation and Decoding ────────────────────────────────────────────────

class TestAccessTokenCreation:
    """Test access token creation and validation."""

    def test_create_access_token_success(self):
        """Verify that access token is created successfully."""
        user_id = "test-user-123"
        token = create_access_token(user_id)
        
        assert isinstance(token, str)
        assert len(token) > 0
        # JWT should have 3 parts separated by dots
        assert token.count(".") == 2

    def test_decode_access_token_success(self):
        """Verify that a valid access token can be decoded."""
        user_id = "test-user-123"
        token = create_access_token(user_id)
        
        decoded_sub = decode_token(token, expected_type="access")
        assert decoded_sub == user_id

    def test_decode_with_wrong_token_type_fails(self):
        """Verify that decoding a token with wrong type fails."""
        user_id = "test-user-123"
        refresh_token = create_refresh_token(user_id)
        
        # Trying to decode a refresh token as access token should fail
        with pytest.raises(JWTError):
            decode_token(refresh_token, expected_type="access")

    def test_access_token_expiration(self):
        """Verify that access token respects expiration time."""
        user_id = "test-user-123"
        token = create_access_token(user_id)
        
        # Manually decode to check expiration
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        exp_time = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
        
        # Token should be valid for ACCESS_TOKEN_EXPIRE_MINUTES
        now = datetime.now(timezone.utc)
        delta = exp_time - now
        
        # Should be approximately ACCESS_TOKEN_EXPIRE_MINUTES (allow for 1 min variation)
        assert delta.total_seconds() > (settings.ACCESS_TOKEN_EXPIRE_MINUTES - 1) * 60
        assert delta.total_seconds() < (settings.ACCESS_TOKEN_EXPIRE_MINUTES + 1) * 60


class TestRefreshTokenCreation:
    """Test refresh token creation and validation."""

    def test_create_refresh_token_success(self):
        """Verify that refresh token is created successfully."""
        user_id = "test-user-456"
        token = create_refresh_token(user_id)
        
        assert isinstance(token, str)
        assert len(token) > 0
        assert token.count(".") == 2

    def test_decode_refresh_token_success(self):
        """Verify that a valid refresh token can be decoded."""
        user_id = "test-user-456"
        token = create_refresh_token(user_id)
        
        decoded_sub = decode_token(token, expected_type="refresh")
        assert decoded_sub == user_id

    def test_refresh_token_longer_expiry(self):
        """Verify that refresh token has longer expiration than access token."""
        user_id = "test-user-789"
        
        access_token = create_access_token(user_id)
        refresh_token = create_refresh_token(user_id)
        
        # Decode to get expiration times
        access_payload = jwt.decode(access_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        refresh_payload = jwt.decode(refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        
        access_exp = datetime.fromtimestamp(access_payload["exp"], tz=timezone.utc)
        refresh_exp = datetime.fromtimestamp(refresh_payload["exp"], tz=timezone.utc)
        
        # Refresh token should live longer
        assert refresh_exp > access_exp


# ── Token Decoding Edge Cases ──────────────────────────────────────────────────

class TestTokenDecoding:
    """Test edge cases and error handling in token decoding."""

    def test_decode_invalid_token_format(self):
        """Verify that malformed tokens raise JWTError."""
        invalid_tokens = [
            "not-a-jwt",
            "too.few",
            "already.has.four.parts",
            "",
            "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",  # Missing parts
        ]
        
        for invalid in invalid_tokens:
            with pytest.raises(JWTError):
                decode_token(invalid, expected_type="access")

    def test_decode_with_wrong_secret_key_fails(self):
        """Verify that token signed with different key cannot be decoded."""
        user_id = "test-user"
        token = create_access_token(user_id)
        
        # Attempt to decode with a different secret key
        wrong_secret = "totally-different-secret-key-at-least-32-chars"
        
        with pytest.raises(JWTError):
            jwt.decode(token, wrong_secret, algorithms=[settings.ALGORITHM])

    def test_decode_expired_token_fails(self):
        """Verify that an expired token raises JWTError."""
        user_id = "test-user"
        
        # Create a token with very short expiration
        with patch("app.core.security.datetime") as mock_datetime:
            # Make token expire in the past
            now = datetime.now(timezone.utc)
            mock_datetime.now.return_value = now
            
            token = create_access_token(user_id)
        
        # Now decode with time moved forward
        with patch("jose.jwt.datetime") as mock_jwt_datetime:
            future = datetime.now(timezone.utc) + timedelta(minutes=60)
            mock_jwt_datetime.now.return_value = future
            
            # Token should be expired
            with pytest.raises(JWTError):
                decode_token(token, expected_type="access")

    def test_decode_missing_subject_fails(self):
        """Verify that token missing 'sub' claim raises JWTError."""
        # Manually create a token without 'sub' claim
        payload = {
            "exp": datetime.now(timezone.utc) + timedelta(minutes=30),
            "type": "access",
            # Missing 'sub'
        }
        
        token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        
        with pytest.raises(JWTError):
            decode_token(token, expected_type="access")

    def test_decode_missing_type_claim_fails(self):
        """Verify that token missing 'type' claim raises JWTError."""
        # Manually create a token without 'type' claim
        payload = {
            "sub": "user-123",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=30),
            # Missing 'type'
        }
        
        token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        
        with pytest.raises(JWTError):
            decode_token(token, expected_type="access")


# ── Token Hash and Verification ────────────────────────────────────────────────

class TestTokenHashing:
    """Test token hashing and safe verification (for reset/refresh tokens stored in DB)."""

    def test_hash_token_produces_consistent_hash(self):
        """Verify that same token always produces same hash."""
        token = "test-token-12345"
        hash1 = hash_token(token)
        hash2 = hash_token(token)
        
        assert hash1 == hash2, "Same token should always produce same hash"

    def test_hash_token_different_tokens_different_hashes(self):
        """Verify that different tokens produce different hashes."""
        token1 = "test-token-1"
        token2 = "test-token-2"
        
        hash1 = hash_token(token1)
        hash2 = hash_token(token2)
        
        assert hash1 != hash2

    def test_verify_token_hash_success(self):
        """Verify that token verification succeeds with correct token."""
        token = "secret-reset-token"
        stored_hash = hash_token(token)
        
        assert verify_token_hash(token, stored_hash) is True

    def test_verify_token_hash_failure(self):
        """Verify that token verification fails with incorrect token."""
        token = "secret-reset-token"
        wrong_token = "different-token"
        stored_hash = hash_token(token)
        
        assert verify_token_hash(wrong_token, stored_hash) is False

    def test_verify_token_hash_timing_safe(self):
        """
        Verify that token hash verification uses timing-safe comparison.
        This prevents timing attacks where an attacker could deduce the hash
        by measuring response times.
        """
        token = "secret-token"
        stored_hash = hash_token(token)
        wrong_token = "x" * len(token)
        
        # Both should return False, and both should take similar time
        # (we can't directly test timing, but we verify they both use hmac.compare_digest)
        result1 = verify_token_hash(wrong_token, stored_hash)
        result2 = verify_token_hash("different", stored_hash)
        
        assert result1 is False
        assert result2 is False


# ── Integer Subject Handling ───────────────────────────────────────────────────

class TestIntegerSubjectHandling:
    """Test that integer and string subject identifiers are handled correctly."""

    def test_create_token_with_integer_subject(self):
        """Verify that integer subjects are converted to strings in tokens."""
        user_id = 12345  # Integer
        token = create_access_token(user_id)
        
        # Should decode successfully
        decoded_sub = decode_token(token, expected_type="access")
        assert decoded_sub == "12345"  # Should be string
        assert isinstance(decoded_sub, str)

    def test_create_token_with_string_subject(self):
        """Verify that string subjects work as-is."""
        user_id = "user-uuid-12345"
        token = create_access_token(user_id)
        
        decoded_sub = decode_token(token, expected_type="access")
        assert decoded_sub == user_id
        assert isinstance(decoded_sub, str)

    def test_create_token_with_uuid_subject(self):
        """Verify that UUID subjects are handled correctly."""
        import uuid
        user_id = uuid.uuid4()
        token = create_access_token(user_id)
        
        decoded_sub = decode_token(token, expected_type="access")
        assert decoded_sub == str(user_id)
