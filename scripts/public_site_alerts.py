"""Compatibility entry point for monitoring.public_site."""

if __package__:
    from .monitoring.public_site import main
else:
    from monitoring.public_site import main

if __name__ == "__main__":
    raise SystemExit(main())
