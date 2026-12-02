import re
import os
from rest_framework.exceptions import ValidationError


def get_client_ip(request):
    """
    Extracts real client IP behind Cloudflare, Render, and standard reverse proxies.
    """
    if not request:
        return "127.0.0.1"

    cf_ip = request.META.get("HTTP_CF_CONNECTING_IP")
    if cf_ip:
        return cf_ip.strip()

    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded_for:
        # First IP in the list is the original client IP
        return x_forwarded_for.split(",")[0].strip()

    x_real_ip = request.META.get("HTTP_X_REAL_IP")
    if x_real_ip:
        return x_real_ip.strip()

    remote_addr = request.META.get("REMOTE_ADDR")
    if remote_addr:
        return remote_addr.strip()

    return "127.0.0.1"


def log_security_event(event_type, severity="INFO", user=None, request=None, description="", metadata=None):
    """
    Utility to record structured SecurityEvent entries.
    """
    try:
        from accounts.models import SecurityEvent
        ip = get_client_ip(request) if request else None
        dev_fp = None
        if request:
            dev_fp = (
                request.data.get("device_fingerprint")
                if hasattr(request, "data") and isinstance(request.data, dict)
                else None
            ) or request.headers.get("X-Device-Fingerprint")

        SecurityEvent.objects.create(
            user=user if (user and getattr(user, "is_authenticated", False)) else None,
            event_type=event_type,
            severity=severity,
            ip_address=ip,
            device_fingerprint=dev_fp,
            description=description,
            metadata=metadata or {},
        )
    except Exception as e:
        # Logging error should never break the request flow
        pass


def validate_strong_password(password):
    """
    Enforces strong password rules:
    - Minimum 8 characters
    - At least 1 uppercase letter
    - At least 1 lowercase letter
    - At least 1 digit
    - At least 1 special character
    """
    if not password or len(password) < 8:
        raise ValidationError("Password must be at least 8 characters long.")

    if not re.search(r"[A-Z]", password):
        raise ValidationError("Password must contain at least one uppercase letter (A-Z).")

    if not re.search(r"[a-z]", password):
        raise ValidationError("Password must contain at least one lowercase letter (a-z).")

    if not re.search(r"[0-9]", password):
        raise ValidationError("Password must contain at least one number (0-9).")

    if not re.search(r'[!@#$%^&*(),.?":{}|<>_\-+=~/\[\]\\]', password):
        raise ValidationError("Password must contain at least one special character (!@#$%^&*...).")

    return True


# Known magic bytes signatures
MAGIC_BYTE_SIGNATURES = {
    "pdf": [b"%PDF-"],
    "docx": [b"PK\x03\x04"],
    "jpg": [b"\xff\xd8\xff"],
    "jpeg": [b"\xff\xd8\xff"],
    "png": [b"\x89PNG\r\n\x1a\n"],
    "gif": [b"GIF87a", b"GIF89a"],
}

# Forbidden binary signatures for text files and disguised scripts/binaries
DANGEROUS_EXECUTABLE_SIGNATURES = [
    b"MZ",               # Windows PE / EXE / DLL
    b"\x7fELF",          # Linux ELF binary
    b"<?php",            # PHP script
    b"<script",          # Embedded HTML script
    b"#!/bin/",          # Shell script
    b"#!/usr/",          # Shell script
]


def validate_file_magic_bytes(uploaded_file, request=None):
    """
    Inspects real binary header (magic bytes) before saving file to disk.
    Prevents file extension spoofing and executable malware uploads.
    """
    if not uploaded_file:
        return uploaded_file

    filename = getattr(uploaded_file, "name", "").lower()
    ext = os.path.splitext(filename)[1].lstrip(".")

    try:
        # Read header bytes
        uploaded_file.seek(0)
        header = uploaded_file.read(2048)
        uploaded_file.seek(0)
    except Exception as e:
        raise ValidationError(f"Unable to read file content for validation: {str(e)}")

    # 1. Global executable / script signature check across all files
    for bad_sig in DANGEROUS_EXECUTABLE_SIGNATURES:
        if header.startswith(bad_sig) or (ext == "txt" and bad_sig in header):
            log_security_event(
                event_type="SPOOFED_FILE_UPLOAD",
                severity="HIGH",
                user=getattr(request, "user", None),
                request=request,
                description=f"Blocked disguised executable/script uploaded as '{filename}'.",
                metadata={"filename": filename, "extension": ext},
            )
            raise ValidationError(
                f"Security Violation: Uploaded file '{filename}' contains disallowed executable or script signatures."
            )

    # 2. Plain Text Verification
    if ext == "txt":
        # Disallow binary null bytes
        if b"\x00" in header:
            log_security_event(
                event_type="SPOOFED_FILE_UPLOAD",
                severity="HIGH",
                user=getattr(request, "user", None),
                request=request,
                description=f"Rejected binary file disguised as .txt: '{filename}'.",
                metadata={"filename": filename},
            )
            raise ValidationError("Security Violation: Text file contains binary characters or null bytes.")
        try:
            header.decode("utf-8")
        except UnicodeDecodeError:
            raise ValidationError("Security Violation: File is not a valid UTF-8 text document.")
        return uploaded_file

    # 3. WebP Image Check (RIFF....WEBP)
    if ext == "webp":
        if not (header.startswith(b"RIFF") and header[8:12] == b"WEBP"):
            log_security_event(
                event_type="SPOOFED_FILE_UPLOAD",
                severity="HIGH",
                user=getattr(request, "user", None),
                request=request,
                description=f"Rejected spoofed .webp image: '{filename}'.",
                metadata={"filename": filename},
            )
            raise ValidationError("File content does not match valid WebP image format.")
        return uploaded_file

    # 4. Standard formats with known magic bytes
    if ext in MAGIC_BYTE_SIGNATURES:
        valid_signatures = MAGIC_BYTE_SIGNATURES[ext]
        matches = any(header.startswith(sig) for sig in valid_signatures)
        if not matches:
            log_security_event(
                event_type="SPOOFED_FILE_UPLOAD",
                severity="HIGH",
                user=getattr(request, "user", None),
                request=request,
                description=f"Rejected spoofed .{ext} file: '{filename}'. Magic bytes mismatch.",
                metadata={"filename": filename, "extension": ext},
            )
            raise ValidationError(
                f"Security Violation: File header does not match expected binary signature for .{ext} files."
            )

    return uploaded_file
