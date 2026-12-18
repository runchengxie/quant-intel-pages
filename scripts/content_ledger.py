"""Compatibility entry point for publication.ledger."""

if __package__:
    from .publication.ledger import main
else:
    from publication.ledger import main

if __name__ == "__main__":
    main()
