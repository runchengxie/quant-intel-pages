"""Compatibility entry point for publication.request."""

if __package__:
    from .publication.request import main
else:
    from publication.request import main

if __name__ == "__main__":
    main()
