"""Compatibility entry point for monitoring.security_review."""

if __package__:
    from .monitoring.security_review import main
else:
    from monitoring.security_review import main

if __name__ == "__main__":
    main()
