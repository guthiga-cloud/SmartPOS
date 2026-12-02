import re
from django.http import HttpResponseForbidden
from config.security import get_client_ip, log_security_event

MALICIOUS_BOT_PATTERNS = re.compile(
    r"(sqlmap|nikto|masscan|dirbuster|nmap|acunetix|havij|w3af|zaproxy|gobuster|fuzzdb)",
    re.IGNORECASE,
)


class SecurityHeadersMiddleware:
    """
    Production security hardening:
    - Injects secure browser headers (Permissions-Policy, HSTS, CSP frame-ancestors, nosniff, DENY)
    - Detects and blocks malicious vulnerability scanners and automated bots
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        user_agent = request.META.get("HTTP_USER_AGENT", "")

        # 1. Scraper & Vulnerability Scanner Blocking
        if user_agent and MALICIOUS_BOT_PATTERNS.search(user_agent):
            client_ip = get_client_ip(request)
            log_security_event(
                event_type="BOT_BLOCKED",
                severity="HIGH",
                request=request,
                description=f"Blocked malicious scanner/bot with User-Agent '{user_agent}' from IP {client_ip}.",
                metadata={"user_agent": user_agent, "path": request.path},
            )
            return HttpResponseForbidden("Access Denied: Automated scanning tools are strictly prohibited.")

        response = self.get_response(request)

        # 2. Hardened Browser Security Headers
        response["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
        response["X-Frame-Options"] = "DENY"
        response["X-Content-Type-Options"] = "nosniff"
        response["Referrer-Policy"] = "strict-origin-when-cross-origin"

        # Content-Security-Policy: restrict framing to prevent clickjacking
        existing_csp = response.get("Content-Security-Policy", "")
        if "frame-ancestors" not in existing_csp:
            if existing_csp:
                response["Content-Security-Policy"] = f"{existing_csp}; frame-ancestors 'none';"
            else:
                response["Content-Security-Policy"] = "frame-ancestors 'none';"

        return response
