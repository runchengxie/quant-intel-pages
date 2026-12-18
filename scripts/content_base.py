"""Compatibility entry point for publication.base."""

if __package__:
    from .publication.base import main
else:
    from publication.base import main

if __name__ == "__main__":
    main()
