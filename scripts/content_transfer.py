"""Compatibility entry point for publication.transfer."""

if __package__:
    from .publication.transfer import main
else:
    from publication.transfer import main

if __name__ == "__main__":
    main()
