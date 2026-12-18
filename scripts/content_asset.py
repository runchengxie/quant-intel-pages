"""Compatibility entry point for publication.asset."""

if __package__:
    from .publication.asset import main
else:
    from publication.asset import main

if __name__ == "__main__":
    main()
